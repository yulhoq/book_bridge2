const { z } = require('zod');

const conditionEnum = z.enum(['new', 'good', 'fair', 'poor']);
const statusEnum = z.enum(['available', 'borrowed', 'unavailable']);

const createBookSchema = z.object({
  categoryId: z.number().int().positive(),
  title: z.string().min(1).max(300),
  author: z.string().min(1).max(200),
  isbn: z.string().max(20).optional(),
  edition: z.string().max(50).optional(),
  condition: conditionEnum,
  coverImageUrl: z.string().url().optional(),
  description: z.string().optional(),
  borrowDurationDays: z.number().int().positive().optional(),
});

const updateBookSchema = z.object({
  categoryId: z.number().int().positive().optional(),
  title: z.string().min(1).max(300).optional(),
  author: z.string().min(1).max(200).optional(),
  isbn: z.string().max(20).optional(),
  edition: z.string().max(50).optional(),
  condition: conditionEnum.optional(),
  status: statusEnum.optional(),
  coverImageUrl: z.string().url().optional(),
  description: z.string().optional(),
  borrowDurationDays: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
});

const listBooksQuerySchema = z.object({
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
  search: z.string().max(200).optional(),
  categoryId: z.string().regex(/^\d+$/).optional(),
  condition: conditionEnum.optional(),
  status: statusEnum.optional(),
  ownerId: z.string().regex(/^\d+$/).optional(),
  sortBy: z.enum(['createdAt', 'title', 'totalBorrows']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

module.exports = { createBookSchema, updateBookSchema, listBooksQuerySchema };
