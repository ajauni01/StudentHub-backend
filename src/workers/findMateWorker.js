const { parentPort, workerData } = require('worker_threads');
const { PrismaClient } = require('@prisma/client');

/*
 * Worker thread to compute friend recommendations
 *
 * This worker thread performs a simple matchmaking algorithm: it loads
 * all users from the database (excluding the current user) and selects
 * a random subset to return as potential mates. This example is
 * intentionally simplistic; in a production system you might use
 * similarity scoring based on course schedules, interests, majors, etc.
 */

// Initialise a Prisma client. In a worker thread we instantiate a new client
// rather than importing the shared singleton to avoid issues with connection
// pooling across threads. Prisma will handle connection management internally.
const prisma = new PrismaClient();

async function findMates(userId) {
  // Fetch the current user; if not found, return empty array
  const currentUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!currentUser) return [];
  // Fetch all other users (excluding current user)
  const candidates = await prisma.user.findMany({ where: { id: { not: userId } } });

  // Compute a similarity score for each candidate based on major and interests
  function computeScore(candidate) {
    let score = 0;
    // match on major
    if (currentUser.major && candidate.major && currentUser.major === candidate.major) {
      score += 2; // weight major match higher than interests
    }
    // match on interests (intersection size)
    if (Array.isArray(currentUser.interests) && Array.isArray(candidate.interests)) {
      const setA = new Set(currentUser.interests.map((s) => s.toLowerCase()));
      const setB = new Set(candidate.interests.map((s) => s.toLowerCase()));
      let intersection = 0;
      for (const item of setA) {
        if (setB.has(item)) intersection++;
      }
      score += intersection;
    }
    // Add a small random component to break ties
    score += Math.random() * 0.1;
    return score;
  }

  const scored = candidates.map((c) => ({ user: c, score: computeScore(c) }));
  // Sort descending by score
  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 5).map(({ user }) => ({ id: user.id, name: user.name, email: user.email }));
  return top;
}

findMates(workerData.userId)
  .then((result) => parentPort.postMessage(result))
  .catch((err) => parentPort.postMessage({ error: err.message }));