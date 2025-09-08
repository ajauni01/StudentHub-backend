const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

/*
 * Fellow interns route
 *
 * This endpoint returns a list of random students who are marked as
 * "interns". In a production system you would filter by internship company
 * or program; here we just pick random students to simulate the feature.
 */

router.get('/', async (req, res, next) => {
  try {
    const { company } = req.query;
    const where = { role: 'student' };
    if (company) {
      where.internshipCompany = company;
    }
    const students = await prisma.user.findMany({ where });
    // Shuffle and select up to 5 for demonstration
    const shuffled = students
      .map((u) => u)
      .sort(() => 0.5 - Math.random());
    const interns = shuffled.slice(0, 5).map((u) => ({ id: u.id, name: u.name, email: u.email, company: u.internshipCompany }));
    res.json(interns);
  } catch (err) {
    next(err);
  }
});

module.exports = router;