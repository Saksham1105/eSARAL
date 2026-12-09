import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  age: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(val)),
    z.number().min(0).max(120).optional()
  ),
  sex: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
  preferredLanguage: z.enum(['en', 'hi']).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  age: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
    z.number().min(0).max(120).nullable().optional()
  ),
  sex: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
  preferredLanguage: z.enum(['en', 'hi']).optional(),
});

export const confirmTestsSchema = z.object({
  testResults: z
    .array(
      z.object({
        testName: z.string().trim().min(1, 'Test name is required'),
        measuredValue: z.number().nullable().optional(),
        rawValue: z.string().optional(),
        unit: z.string().optional(),
        referenceRange: z
          .object({
            low: z.number().nullable().optional(),
            high: z.number().nullable().optional(),
            text: z.string().optional(),
            source: z.enum(['lab_report', 'standard_reference', 'unavailable']).optional(),
          })
          .optional(),
      })
    )
    .min(1, 'At least one test result is required'),
  age: z.number().min(0).max(120).nullable().optional(),
  sex: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
});

export const chatMessageSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  language: z.enum(['en', 'hi']).optional(),
});

export const hospitalRegisterSchema = z.object({
  hospitalName: z.string().trim().min(2, 'Hospital name is required').max(140),
  email: z.string().trim().email('Valid official email is required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  address: z.string().trim().min(4, 'Address is required').max(300),
  contactNumber: z.string().trim().min(6, 'Contact number is required').max(30),
  registrationNumber: z.string().trim().min(3, 'Registration/license number is required').max(80),
  documentNote: z.string().trim().max(300).optional(),
});

export const hospitalProfileUpdateSchema = z.object({
  hospitalName: z.string().trim().min(2).max(140).optional(),
  address: z.string().trim().min(4).max(300).optional(),
  contactNumber: z.string().trim().min(6).max(30).optional(),
});

export const createPatientSchema = z.object({
  name: z.string().trim().min(2, 'Patient name is required').max(100),
  patientCode: z.string().trim().min(2).max(40).optional().or(z.literal('')),
  email: z.string().trim().email('Valid email required').toLowerCase().optional().or(z.literal('')),
  phone: z.string().trim().max(30).optional(),
  age: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
    z.number().min(0).max(120).nullable().optional()
  ),
  sex: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
  consentGranted: z.boolean().refine((v) => v === true, {
    message: 'Explicit patient consent is required before registering or accessing records.',
  }),
  consentPurpose: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const adminHospitalActionSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});
