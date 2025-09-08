/*
 * StudentHub backend entry point
 *
 * This application exposes a RESTful API for the StudentHub platform. It is built
 * on Express and uses MongoDB via Mongoose for persistence. The API is
 * organised by feature area to allow incremental development: jobs, organisations,
 * volunteering, housing, navigation, internships, mates, fellow interns, alumni,
 * books, and international services. Each module registers its own routes on
 * the Express app.
 *
 * To keep the server responsive, the "find mates" endpoint delegates its heavy
 * recommendation logic to a worker thread. The worker is defined in
 * `workers/findMateWorker.js` and communicates with the main thread via
 * message passing. See that file for more details.
 */

const express = require('express');
// Use Prisma instead of Mongoose for database access
const prisma = require('./src/prismaClient');
const dotenv = require('dotenv');

// Load environment variables from .env if present
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
// The MongoDB connection URI is provided via the DATABASE_URI env var for Prisma

// Middleware to parse JSON bodies
app.use(express.json());

// Basic health endpoint
app.get('/', (req, res) => {
  res.json({ status: 'StudentHub API is running' });
});

// Register feature routes
app.use('/jobs', require('./src/routes/jobs'));
app.use('/orgs', require('./src/routes/organisations'));
app.use('/volunteer', require('./src/routes/volunteer'));
app.use('/housing', require('./src/routes/housing'));
app.use('/navigation', require('./src/routes/navigation'));
app.use('/internships', require('./src/routes/internships'));
app.use('/mates', require('./src/routes/mates'));
app.use('/interns', require('./src/routes/interns'));
app.use('/alumni', require('./src/routes/alumni'));
app.use('/books', require('./src/routes/books'));
app.use('/international', require('./src/routes/international'));

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

// Start the server and ensure Prisma can connect to the database. Prisma
// establishes a connection pool lazily on first query, but calling
// $connect() explicitly here allows us to catch configuration errors early.
async function start() {
  try {
    await prisma.$connect();
    console.log('Prisma connected to the database');
    app.listen(PORT, () => {
      console.log(`StudentHub API listening on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to connect to the database', error);
    process.exit(1);
  }
}

start();