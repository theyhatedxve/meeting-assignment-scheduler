export const MIGRATION_003_SQL = `
ALTER TABLE congregation_settings
  ADD COLUMN program_language TEXT NOT NULL DEFAULT 'en' CHECK (program_language IN ('en', 'war'));
`;
