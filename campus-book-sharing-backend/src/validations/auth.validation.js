const { z } = require('zod');

const registerSchema = z.object({
  universityEmail: z.string().email('Must be a valid email address').max(255),
  studentId: z.string().min(1).max(50),
  fullName: z.string().min(2).max(200),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100),
  phoneNumber: z.string().max(20).optional(),
  department: z.string().max(100).optional(),
});

const loginSchema = z.object({
  universityEmail: z.string().email(),
  password: z.string().min(1, 'Password is required'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(100),
});

module.exports = { registerSchema, loginSchema, changePasswordSchema };
