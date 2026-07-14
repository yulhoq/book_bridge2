const { PrismaClient } = require('@prisma/client');
const env = require('./env');

// Prisma returns BigInt for BigInt columns (all our IDs). BigInt is not
// natively JSON-serializable, so we teach it to serialize as a string.
// This keeps IDs precise (no float rounding) across the API boundary.
// eslint-disable-next-line no-extend-native
BigInt.prototype.toJSON = function toJSON() {
  return this.toString();
};

// Reuse a single PrismaClient instance across hot-reloads / serverless
// invocations (important on Vercel, where modules can be re-evaluated
// but the process may be reused between invocations).
const globalForPrisma = globalThis;

const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: env.isProduction ? ['error', 'warn'] : ['query', 'error', 'warn'],
  });

if (!env.isProduction) {
  globalForPrisma.prisma = prisma;
}

module.exports = prisma;
