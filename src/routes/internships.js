const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

// List internships (both non-profit and general). Query param "nonprofit=true" filters only volunteer internships.
router.get('/', async (req, res, next) => {
  try {
    const { nonprofit } = req.query;
    const where = { type: 'internship', isActive: true };
    if (nonprofit === 'true') {
      // Prisma JSON filter on meta.nonprofit field
      where.AND = [ { meta: { path: ['nonprofit'], equals: true } } ];
    }
    const jobs = await prisma.job.findMany({ where });
    res.json(jobs);
  } catch (err) {
    next(err);
  }
});

// POST /internships
// Create internship listing
router.post('/', async (req, res, next) => {
  try {
    const { title, description, organisation, location, payRate, postedBy, meta } = req.body;
    if (!title || !description || !postedBy) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const user = await prisma.user.findUnique({ where: { id: postedBy } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    const job = await prisma.job.create({
      data: {
        title,
        description,
        type: 'internship',
        location,
        payRate,
        postedBy: { connect: { id: postedBy } },
        organisation: organisation ? { connect: { id: organisation } } : undefined,
        meta,
      },
    });
    res.status(201).json(job);
  } catch (err) {
    next(err);
  }
});

module.exports = router;