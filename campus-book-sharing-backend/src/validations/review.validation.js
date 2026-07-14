const { z } = require('zod');

const createReviewSchema = z.object({
  transactionId: z.string().regex(/^\d+$/, 'transactionId must be numeric'),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).optional(),
});

const updateReviewSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  comment: z.string().max(2000).optional(),
});

module.exports = { createReviewSchema, updateReviewSchema };
