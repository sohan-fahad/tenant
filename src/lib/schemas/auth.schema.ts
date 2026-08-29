import { z } from 'zod/v4';

// Client-side validation schemas for the auth forms. Kept in sync with what
// better-auth enforces server-side (password ≥ 8). superforms validates these
// on the client; the actual auth calls run in each page's `onUpdate`.

export const loginSchema = z.object({
	email: z.email('Enter a valid email address'),
	password: z.string().min(1, 'Password is required')
});
export type LoginSchema = z.infer<typeof loginSchema>;

export const signupSchema = z.object({
	name: z.string().min(1, 'Name is required'),
	email: z.email('Enter a valid email address'),
	password: z.string().min(8, 'Password must be at least 8 characters')
});
export type SignupSchema = z.infer<typeof signupSchema>;

export const forgotPasswordSchema = z.object({
	email: z.email('Enter a valid email address')
});
export type ForgotPasswordSchema = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
	.object({
		password: z.string().min(8, 'Password must be at least 8 characters'),
		confirm: z.string().min(1, 'Please confirm your password')
	})
	.refine((v) => v.password === v.confirm, {
		message: 'Passwords do not match',
		path: ['confirm']
	});
export type ResetPasswordSchema = z.infer<typeof resetPasswordSchema>;
