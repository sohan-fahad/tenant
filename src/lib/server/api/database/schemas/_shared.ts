import { integer, text } from 'drizzle-orm/sqlite-core';
import { createId } from '@paralleldrive/cuid2';

// ─── COLUMN HELPERS ───────────────────────────────────────────────────────────
// Kept free of any table import so every *.schema.ts file can depend on it
// without creating an import cycle. The `auditCols()` helper lives in
// better-auth.schema.ts instead, because each of its columns FKs to `users`.

export const id = () =>
	text('id')
		.primaryKey()
		.$defaultFn(() => createId());

export const createdAt = () =>
	integer('created_at', { mode: 'timestamp' })
		.notNull()
		.$defaultFn(() => new Date());

export const updatedAt = () =>
	integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.$defaultFn(() => new Date());

// ─── ENUM VALUES ──────────────────────────────────────────────────────────────
// The school `ROLES` enum was removed — authorization is org-scoped RBAC now.

export const USER_STATUSES = ['active', 'inactive', 'suspended'] as const;
export const SALARY_TYPES = ['fixed', 'per_class'] as const;
export const EMPLOYMENT_TYPES = ['permanent', 'contract'] as const;
export const PAYMENT_TYPES = ['monthly', 'one_time'] as const;
export const BATCH_STATUSES = ['active', 'completed', 'cancelled'] as const;
export const ENROLLMENT_STATUSES = ['active', 'dropped', 'completed'] as const;
export const ROUTINE_TYPES = ['class', 'exam'] as const;
export const RECURRENCE_TYPES = ['none', 'weekly', 'custom'] as const;
export const EXAM_TYPES = ['MCQ', 'CQ', 'Mixed'] as const;
export const ATTENDANCE_STATUSES = ['present', 'absent', 'late'] as const;
export const ATTENDANCE_SESSION_STATUSES = ['draft', 'finalized'] as const;
export const TRANSACTION_TYPES = ['income', 'expense', 'transfer'] as const;
export const TRANSACTION_HEAD_TYPES = ['income', 'expense'] as const;
export const PAYMENT_METHODS = ['cash', 'bkash', 'bank', 'nagad', 'other'] as const;
export const PAYMENT_STATUSES = ['paid', 'partial', 'unpaid', 'closed'] as const;
export const TRANSACTION_STATUSES = ['pending', 'completed', 'failed'] as const;
export const QR_SCAN_TYPES = ['entry', 'exit'] as const;
export const TEACHER_PAYMENT_STATUSES = ['pending', 'released'] as const;
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export const FORM_STATUSES = ['draft', 'published', 'closed'] as const;
export const FORM_QUESTION_TYPES = [
	'short_text',
	'long_text',
	'multiple_choice',
	'checkboxes',
	'dropdown',
	'linear_scale',
	'date',
	'time',
	'section'
] as const;
