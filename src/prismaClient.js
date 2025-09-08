/**
 * Prisma client singleton
 *
 * This module exports a single instance of the PrismaClient. Creating
 * multiple instances of PrismaClient in the same application can lead
 * to connection limits being exhausted (especially when using the MongoDB
 * provider). By centralising the client here, all parts of the backend
 * share the same database connection pool.
 */

const { PrismaClient } = require('@prisma/client');

// Instantiate a single PrismaClient. In production you may enable
// additional logging by passing options: new PrismaClient({ log: ['query'] })
const prisma = new PrismaClient();

module.exports = prisma;