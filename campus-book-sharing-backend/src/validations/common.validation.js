const { z } = require('zod');

// BigInt-backed IDs arrive as strings in URL params / JSON bodies.
// This validator ensures the string is a positive integer string.
const idParam = z.string().regex(/^\d+$/, 'Must be a numeric id');

const paginationQuery = z.object({
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
});

module.exports = { idParam, paginationQuery };
