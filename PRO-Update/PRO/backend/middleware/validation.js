import { z } from 'zod';

// Common validation schemas
const emailSchema = z.string().email('Invalid email format').max(100, 'Email must be less than 100 characters');
const passwordSchema = z.string().min(6, 'Password must be at least 6 characters').max(128, 'Password must be less than 128 characters');
const nameSchema = z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters').trim();

// Auth validation schemas
export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  role: z.enum(['Admin', 'CafeStaff', 'Student']).optional().default('Student'),
  faceEmbedding: z.array(z.number()).optional().default([])
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required')
});

// User management validation schemas
export const createUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  role: z.enum(['Admin', 'CafeStaff', 'Student']),
  studentId: z.string().max(20, 'Student ID must be less than 20 characters').optional(),
  registrarId: z.string().max(20, 'Registrar ID must be less than 20 characters').optional(),
  phone: z.string().max(20, 'Phone number must be less than 20 characters').optional(),
  department: z.string().max(100, 'Department must be less than 100 characters').optional(),
  year: z.enum(['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', 'Graduate']).optional(),
  program: z.string().max(100, 'Program must be less than 100 characters').optional(),
  isCafeStudent: z.boolean().optional().default(true),
  isSpecialCase: z.boolean().optional().default(false),
  specialCaseReason: z.string().max(200, 'Special case reason must be less than 200 characters').optional(),
  dietaryRestrictions: z.array(z.enum(['vegetarian', 'vegan', 'halal', 'gluten-free', 'dairy-free', 'nut-allergy', 'other'])).optional().default([]),
  dietaryNotes: z.string().max(300, 'Dietary notes must be less than 300 characters').optional()
});

export const updateUserSchema = z.object({
  name: nameSchema.optional(),
  email: emailSchema.optional(),
  role: z.enum(['Admin', 'CafeStaff', 'Student']).optional(),
  studentId: z.string().max(20, 'Student ID must be less than 20 characters').optional(),
  registrarId: z.string().max(20, 'Registrar ID must be less than 20 characters').optional(),
  phone: z.string().max(20, 'Phone number must be less than 20 characters').optional(),
  department: z.string().max(100, 'Department must be less than 100 characters').optional(),
  year: z.enum(['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', 'Graduate']).optional(),
  program: z.string().max(100, 'Program must be less than 100 characters').optional(),
  isCafeStudent: z.boolean().optional(),
  isSpecialCase: z.boolean().optional(),
  specialCaseReason: z.string().max(200, 'Special case reason must be less than 200 characters').optional(),
  status: z.enum(['active', 'inactive', 'suspended', 'graduated']).optional(),
  dietaryRestrictions: z.array(z.enum(['vegetarian', 'vegan', 'halal', 'gluten-free', 'dairy-free', 'nut-allergy', 'other'])).optional(),
  dietaryNotes: z.string().max(300, 'Dietary notes must be less than 300 characters').optional()
});

// Menu validation schemas
export const createMenuItemSchema = z.object({
  name: z.string().min(1, 'Menu item name is required').max(100, 'Name must be less than 100 characters'),
  description: z.string().max(500, 'Description must be less than 500 characters').optional(),
  category: z.enum(['breakfast', 'lunch', 'dinner', 'snack', 'beverage']),
  price: z.number().min(0, 'Price must be non-negative').max(1000, 'Price must be less than 1000'),
  available: z.boolean().optional().default(true),
  dietaryInfo: z.array(z.enum(['vegetarian', 'vegan', 'halal', 'gluten-free', 'dairy-free', 'nut-allergy', 'other'])).optional().default([]),
  allergens: z.array(z.string()).optional().default([]),
  calories: z.number().min(0, 'Calories must be non-negative').max(5000, 'Calories must be less than 5000').optional(),
  preparationTime: z.number().min(1, 'Preparation time must be at least 1 minute').max(180, 'Preparation time must be less than 180 minutes').optional()
});

export const updateMenuItemSchema = z.object({
  name: z.string().min(1, 'Menu item name is required').max(100, 'Name must be less than 100 characters').optional(),
  description: z.string().max(500, 'Description must be less than 500 characters').optional(),
  category: z.enum(['breakfast', 'lunch', 'dinner', 'snack', 'beverage']).optional(),
  price: z.number().min(0, 'Price must be non-negative').max(1000, 'Price must be less than 1000').optional(),
  available: z.boolean().optional(),
  dietaryInfo: z.array(z.enum(['vegetarian', 'vegan', 'halal', 'gluten-free', 'dairy-free', 'nut-allergy', 'other'])).optional(),
  allergens: z.array(z.string()).optional(),
  calories: z.number().min(0, 'Calories must be non-negative').max(5000, 'Calories must be less than 5000').optional(),
  preparationTime: z.number().min(1, 'Preparation time must be at least 1 minute').max(180, 'Preparation time must be less than 180 minutes').optional()
});

// Validation middleware factory
export const validate = (schema) => {
  return (req, res, next) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errorMessages = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }));
        return res.status(400).json({
          message: 'Validation failed',
          errors: errorMessages
        });
      }
      return res.status(400).json({ message: 'Invalid request data' });
    }
  };
};

// Query parameter validation
export const validateQuery = (schema) => {
  return (req, res, next) => {
    try {
      schema.parse(req.query);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errorMessages = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }));
        return res.status(400).json({
          message: 'Query validation failed',
          errors: errorMessages
        });
      }
      return res.status(400).json({ message: 'Invalid query parameters' });
    }
  };
};

// Common query schemas
export const paginationSchema = z.object({
  page: z.string().transform(Number).refine(n => n >= 1, 'Page must be at least 1').optional().default('1'),
  limit: z.string().transform(Number).refine(n => n >= 1 && n <= 100, 'Limit must be between 1 and 100').optional().default('10')
});

export const userFilterSchema = z.object({
  role: z.enum(['Admin', 'CafeStaff', 'Student']).optional(),
  status: z.enum(['active', 'inactive', 'suspended', 'graduated']).optional(),
  department: z.string().optional(),
  isCafeStudent: z.string().transform(val => val === 'true').optional(),
  search: z.string().max(100, 'Search term must be less than 100 characters').optional()
}).merge(paginationSchema);
