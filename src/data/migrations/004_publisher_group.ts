export const MIGRATION_004_SQL = `
ALTER TABLE publishers ADD COLUMN group_number INTEGER NULL
  CHECK (group_number IS NULL OR (typeof(group_number) = 'integer' AND group_number BETWEEN 1 AND 5));
`;
