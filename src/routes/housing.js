const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

// GET /housing
// List housing sublease posts
router.get('/', async (req, res, next) => {
  try {
    const { q, location, minRate, maxRate, sort } = req.query;
    const where = { type: 'housing', isActive: true };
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
    else if (sort === 'priceAsc') orderBy = { payRate: 'asc' };
    else if (sort === 'priceDesc') orderBy = { payRate: 'desc' };
    else orderBy = { postedAt: 'desc' };
    const posts = await prisma.job.findMany({ where, orderBy });
    res.json(posts);
  } catch (err) {
    next(err);
  }
});

// POST /housing
// Create housing sublease post
router.post('/', async (req, res, next) => {
  try {
    const { title, description, location, payRate, postedBy, meta } = req.body;
    if (!title || !description || !postedBy) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const user = await prisma.user.findUnique({ where: { id: postedBy } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    const post = await prisma.job.create({
      data: {
        title,
        description,
        location,
        payRate,
        type: 'housing',
        postedBy: { connect: { id: postedBy } },
        meta,
      },
    });
    res.status(201).json(post);
  } catch (err) {
    next(err);
  }
});

module.exports = router;