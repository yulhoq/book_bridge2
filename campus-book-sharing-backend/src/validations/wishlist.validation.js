const { z } = require('zod');

const addWishlistItemSchema = z.object({
  bookId: z.string().regex(/^\d+$/, 'bookId must be numeric'),
});

module.exports = { addWishlistItemSchema };
