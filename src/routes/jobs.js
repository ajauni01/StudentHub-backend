const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

// GET /jobs
// List jobs, optionally filtering by type or organisation
router.get('/', async (req, res, next) => {
  try {
    const { type, org, q, minRate, maxRate, sort } = req.query;
    // Build Prisma where clause
    const where = { isActive: true };
    if (type) {
      where.type = type;
    }
    if (org) {
      // organisationId must match the provided ID
      where.organisationId = org;
    }
    if (q) {
      // Case-insensitive search on title or description
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }
    // Pay rate range filter
    const payRateFilter = {};
    if (minRate) payRateFilter.gte = parseFloat(minRate);
    if (maxRate) payRateFilter.lte = parseFloat(maxRate);
    if (Object.keys(payRateFilter).length > 0) {
      where.payRate = payRateFilter;
    }
    // Determine sort order
    let orderBy;
    if (sort === 'oldest') {
      orderBy = { postedAt: 'asc' };
    } else if (sort === 'payAsc') {
      orderBy = { payRate: 'asc' };
    } else if (sort === 'payDesc') {
      orderBy = { payRate: 'desc' };
    } else {
      orderBy = { postedAt: 'desc' };
    }
    const jobs = await prisma.job.findMany({
      where,
      orderBy,
      include: {
        organisation: {
          select: { name: true, slug: true },
        },
      },
    });
    res.json(jobs);
  } catch (err) {
    next(err);
  }
});

// POST /jobs
// Create a new job. Requires postedBy in body and type property.
router.post('/', async (req, res, next) => {
  try {
    const { title, description, type, organisation, location, payRate, postedBy, meta } = req.body;
    if (!title || !description || !type || !postedBy) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    // Validate that the posting user exists
    const user = await prisma.user.findUnique({ where: { id: postedBy } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    // Optional: validate organisation exists if provided
    if (organisation) {
      const orgCheck = await prisma.organization.findUnique({ where: { id: organisation } });
      if (!orgCheck) {
        return res.status(404).json({ error: 'Organisation not found' });
      }
    }
    const job = await prisma.job.create({
      data: {
        title,
        description,
        type,
        organisation: organisation ? { connect: { id: organisation } } : undefined,
        location,
        payRate,
        postedBy: { connect: { id: postedBy } },
        meta,
      },
      include: {
        organisation: { select: { name: true, slug: true } },
      },
    });
    res.status(201).json(job);
  } catch (err) {
    next(err);
  }
});

// GET /jobs/:id
// Retrieve a specific job
router.get('/:id', async (req, res, next) => {
  try {
    const job = await prisma.job.findUnique({
      where: { id: req.params.id },
      include: {
        organisation: { select: { name: true, slug: true } },
        applications: true,
      },
    });
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.json(job);
  } catch (err) {
    next(err);
  }
});

// PUT /jobs/:id
// Update a job. Accepts partial fields.
router.put('/:id', async (req, res, next) => {
  try {
    const updates = req.body;
    // Prevent updating the ID field
    if (updates.id) delete updates.id;
    const job = await prisma.job.update({
      where: { id: req.params.id },
      data: updates,
    });
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.json(job);
  } catch (err) {
    // If record not found, Prisma throws a specific error code
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Job not found' });
    }
    next(err);
  }
});

// POST /jobs/:id/apply
// Submit an application for a job. Requires applicant and optional note in body.
router.post('/:id/apply', async (req, res, next) => {
  try {
    const { applicant, note } = req.body;
    if (!applicant) {
      return res.status(400).json({ error: 'Applicant userId is required' });
    }
    // Verify job exists
    const job = await prisma.job.findUnique({ where: { id: req.params.id } });
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    // Verify applicant exists
    const user = await prisma.user.findUnique({ where: { id: applicant } });
    if (!user) {
      return res.status(404).json({ error: 'Applicant not found' });
    }
    // Prevent duplicate applications
    const existing = await prisma.application.findFirst({
      where: {
        jobId: req.params.id,
        applicantId: applicant,
      },
    });
    if (existing) {
      return res.status(409).json({ error: 'You have already applied to this job' });
    }
    await prisma.application.create({
      data: {
        job: { connect: { id: req.params.id } },
        applicant: { connect: { id: applicant } },
        note,
      },
    });
    res.status(201).json({ message: 'Application submitted' });
  } catch (err) {
    next(err);
  }
});

// DELETE /jobs/:id
// Soft delete: mark as inactive
router.delete('/:id', async (req, res, next) => {
  try {
    const job = await prisma.job.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.json({ message: 'Job deactivated' });
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Job not found' });
    }
    next(err);
  }
});

module.exports = router;