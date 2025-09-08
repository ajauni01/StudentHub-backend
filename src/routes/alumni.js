const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

/*
 * Alumni connector route
 *
 * Returns a list of alumni. Alumni are users with the `alumni` role and
 * optional metadata such as graduation year and major. Clients can
 * optionally filter by `major` to find alumni from a particular field of
 * study. If no alumni exist for the given major, the endpoint falls back
 * to returning the most recently created alumni users. This improved
 * implementation makes the feature dynamic and meaningful for students
 * seeking mentors.
 */
router.get('/', async (req, res, next) => {
  try {
    const { major } = req.query;
    // Build Prisma where clause: role must be 'alumni'. Optionally filter by major.
    const where = { role: 'alumni' };
    if (major) {
      where.major = major;
    }
    // Fetch up to 10 alumni ordered by creation date descending
    let alumni = await prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    // If filtering by major yields no results and a major filter was provided,
    // fall back to any alumni
    if (major && alumni.length === 0) {
      alumni = await prisma.user.findMany({
        where: { role: 'alumni' },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });
    }
    res.json(
      alumni.map((a) => ({
        id: a.id,
        name: a.name,
        email: a.email,
        major: a.major,
        graduationYear: a.graduationYear,
      }))
    );
  } catch (err) {
    next(err);
  }
});

module.exports = router;