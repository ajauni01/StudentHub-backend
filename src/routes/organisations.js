const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

// List all organisations
router.get('/', async (req, res, next) => {
  try {
    const orgs = await prisma.organization.findMany();
    res.json(orgs);
  } catch (err) {
    next(err);
  }
});

// Create a new organisation
router.post('/', async (req, res, next) => {
  try {
    const { name, description, slug, createdBy } = req.body;
    if (!name || !slug || !createdBy) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    // Validate user exists
    const user = await prisma.user.findUnique({ where: { id: createdBy } });
    if (!user) {
      return res.status(404).json({ error: 'Creator not found' });
    }
    // Attempt to create organisation; unique constraint on slug will throw if conflict
    const org = await prisma.organization.create({
      data: {
        name,
        description,
        slug,
        createdBy: { connect: { id: createdBy } },
      },
    });
    // Create membership for creator as admin
    await prisma.orgMembership.create({
      data: {
        organisation: { connect: { id: org.id } },
        user: { connect: { id: createdBy } },
        role: 'admin',
      },
    });
    res.status(201).json(org);
  } catch (err) {
    if (err.code === 'P2002') {
      // Unique constraint violation (slug)
      return res.status(409).json({ error: 'Slug already in use' });
    }
    next(err);
  }
});

// Get organisation details
router.get('/:id', async (req, res, next) => {
  try {
    const org = await prisma.organization.findUnique({ where: { id: req.params.id } });
    if (!org) return res.status(404).json({ error: 'Organisation not found' });
    res.json(org);
  } catch (err) {
    next(err);
  }
});

// Add member to organisation
router.post('/:id/members', async (req, res, next) => {
  try {
    const { userId, role } = req.body;
    const org = await prisma.organization.findUnique({ where: { id: req.params.id } });
    if (!org) return res.status(404).json({ error: 'Organisation not found' });
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    await prisma.orgMembership.create({
      data: {
        organisation: { connect: { id: req.params.id } },
        user: { connect: { id: userId } },
        role: role || 'member',
      },
    });
    res.status(201).json({ message: 'Member added' });
  } catch (err) {
    if (err.code === 'P2002') {
      // Duplicate membership
      return res.status(409).json({ error: 'User already member of organisation' });
    }
    next(err);
  }
});

// List jobs within an organisation
router.get('/:id/jobs', async (req, res, next) => {
  try {
    const jobs = await prisma.job.findMany({ where: { organisationId: req.params.id, isActive: true } });
    res.json(jobs);
  } catch (err) {
    next(err);
  }
});

module.exports = router;