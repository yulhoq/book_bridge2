const { z } = require('zod');

const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(200).optional(),
  phoneNumber: z.string().max(20).optional(),
  department: z.string().max(100).optional(),
  profilePhotoUrl: z.string().url().optional(),
});

module.exports = { updateProfileSchema };
