const { z } = require('zod');

const createBorrowRequestSchema = z.object({
  bookId: z.string().regex(/^\d+$/, 'bookId must be numeric'),
  message: z.string().max(1000).optional(),
});

module.exports = { createBorrowRequestSchema };
