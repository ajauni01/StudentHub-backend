const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

// GET /volunteer
// Return all volunteering opportunities
router.get('/', async (req, res, next) => {
  try {
    const { q, location, minRate, maxRate, sort } = req.query;
    const where = { type: 'volunteer', isActive: true };
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (location) {
      where.location = { contains: location, mode: 'insensitive' };
    }
    const rateFilter = {};
    if (minRate) rateFilter.gte = parseFloat(minRate);
    if (maxRate) rateFilter.lte = parseFloat(maxRate);
    if (Object.keys(rateFilter).length) {
      where.payRate = rateFilter;
    }
    let orderBy;
    if (sort === 'oldest') orderBy = { postedAt: 'asc' };
    else if (sort === 'payAsc') orderBy = { payRate: 'asc' };
    else if (sort === 'payDesc') orderBy = { payRate: 'desc' };
    else orderBy = { postedAt: 'desc' };
    const jobs = await prisma.job.findMany({ where, orderBy });
    res.json(jobs);
  } catch (err) {
    next(err);
  }
});

// POST /volunteer
// Create a volunteering opportunity
router.post('/', async (req, res, next) => {
  try {
    const { title, description, organisation, location, postedBy, meta } = req.body;
    if (!title || !description || !postedBy) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const user = await prisma.user.findUnique({ where: { id: postedBy } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    const job = await prisma.job.create({
      data: {
        title,
        description,
        location,
        type: 'volunteer',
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