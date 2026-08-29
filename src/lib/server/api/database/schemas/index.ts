// Barrel consumed by drizzle.config.ts (`schema`) and database/connection.ts.
// Every table, enum, inferred type and relation must be re-exported here or
// Drizzle's relational query builder / migration generator will not see it.
//
// Order matters for the import graph: _shared -> better-auth -> organization ->
// rbac -> relations.

export * from './_shared';
export * from './better-auth.schema';
export * from './organization.schema';
export * from './rbac.schema';
export * from './relations.schema';
