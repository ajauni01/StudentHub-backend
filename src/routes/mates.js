const express = require('express');
const router = express.Router();
const { Worker } = require('worker_threads');
const path = require('path');
const prisma = require('../prismaClient');

/*
 * Find mates route
 *
 * This endpoint returns a list of recommended "mates" (friends) for a given
 * user. Because matchmaking can be computationally expensive (e.g. running
 * similarity calculations over user profiles), the work is delegated to a
 * separate worker thread implemented in `workers/findMateWorker.js`. This
 * keeps the event loop responsive for other requests.
 */

router.get('/', async (req, res, next) => {
  try {
    const { userId } = req.query;
    if (!userId) {
      return res.status(400).json({ error: 'userId query parameter required' });
    }
    // Verify the user exists using Prisma
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    // Spawn a worker to perform recommendations
    const worker = new Worker(path.join(__dirname, '../workers/findMateWorker.js'), {
      workerData: { userId },
    });
    worker.on('message', (result) => {
      res.json({ userId, mates: result });
    });
    worker.on('error', (error) => {
      console.error('findMate worker error', error);
      res.status(500).json({ error: 'Failed to find mates' });
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;