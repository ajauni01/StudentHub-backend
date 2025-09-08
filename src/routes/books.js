const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

// GET /books
// List all book posts (buy/sell)
router.get('/', async (req, res, next) => {
  try {
    const { q, minRate, maxRate, sort } = req.query;
    const where = { type: 'book', isActive: true };
    // Search by title or description
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }
    // Price range filtering
    const rateFilter = {};
    if (minRate) rateFilter.gte = parseFloat(minRate);
    if (maxRate) rateFilter.lte = parseFloat(maxRate);
    if (Object.keys(rateFilter).length) {
      where.payRate = rateFilter;
    }
    // Sorting
    let orderBy;
    if (sort === 'priceAsc') {
      orderBy = { payRate: 'asc' };
    } else if (sort === 'priceDesc') {
      orderBy = { payRate: 'desc' };
    } else {
      orderBy = { postedAt: 'desc' };
    }
    const books = await prisma.job.findMany({
      where,
      orderBy,
    });
    res.json(books);
  } catch (err) {
    next(err);
  }
});

// POST /books
// Create a book listing
router.post('/', async (req, res, next) => {
  try {
    const { title, description, location, payRate, postedBy, meta } = req.body;
    if (!title || !description || !postedBy) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    // Validate user exists
    const user = await prisma.user.findUnique({ where: { id: postedBy } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    const job = await prisma.job.create({
      data: {
        title,
        description,
        location,
        payRate,
        type: 'book',
        postedBy: { connect: { id: postedBy } },
        meta,
      },
    });
    res.status(201).json(job);
  } catch (err) {
    next(err);
  }
});

module.exports = router;