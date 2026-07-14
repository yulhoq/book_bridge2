const { z } = require('zod');

const createNotificationSchema = z.object({
  recipientId: z.string().regex(/^\d+$/, 'recipientId must be numeric'),
  type: z.string().min(1).max(50),
  title: z.string().min(1).max(200),
  message: z.string().min(1),
  relatedObjectType: z.string().max(50).optional(),
  relatedObjectId: z.string().regex(/^\d+$/).optional(),
});

module.exports = { createNotificationSchema };
