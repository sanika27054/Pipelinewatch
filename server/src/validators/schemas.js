const { z } = require('zod');

const statuses = ['success', 'failed', 'running'];

const pipelineSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60, 'Name must be 60 characters or fewer'),
  repoUrl: z.string().trim().url('Repository URL must be a valid URL').or(z.literal('')).default(''),
  description: z.string().trim().max(280, 'Description must be 280 characters or fewer').default(''),
});

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be 128 characters or fewer')
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,128}$/,
    'Use 8-128 characters with an uppercase letter, a lowercase letter, a number, and a special character'
  );

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email address').transform((email) => email.toLowerCase()),
  password: passwordSchema,
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').transform((email) => email.toLowerCase()),
  password: z.string().min(1, 'Password is required').max(128),
});

const webhookPayloadSchema = z.object({
  status: z.enum(statuses),
  branch: z.string().trim().min(1).max(100),
  commit: z.string().trim().min(7, 'Commit must be at least 7 characters').max(40),
  durationSeconds: z.number().min(0).default(0),
  startedAt: z.coerce.date().optional(),
});

const buildQuerySchema = z.object({
  pipeline: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid pipeline id').optional(),
  status: z.enum(statuses).optional(),
  branch: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

module.exports = {
  pipelineSchema,
  passwordSchema,
  registerSchema,
  loginSchema,
  webhookPayloadSchema,
  buildQuerySchema,
};
