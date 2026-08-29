import { createId } from '@paralleldrive/cuid2';

/**
 * Primary keys are cuid2 rather than playcity's ulid: every existing row in the
 * D1 database already carries a cuid2 id (see schemas/_shared.ts `id()`), so the
 * generator has to stay consistent with the data on disk.
 */
const generateId = () => createId();

export const DbUtils = {
	generateId
};
