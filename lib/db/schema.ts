import { int, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const practiceList = sqliteTable('practice_list', {
  id: int('id').primaryKey({ autoIncrement: true }),
  case_id: text('case_id').notNull(),
  puzzle_type: text('puzzle_type').notNull().default('3x3'),
  selected_alg_id: text('selected_alg_id'),
  sort_order: int('sort_order').notNull().default(0),
  added_at: int('added_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
});

export const solveHistory = sqliteTable('solve_history', {
  id: int('id').primaryKey({ autoIncrement: true }),
  case_id: text('case_id').notNull(),
  puzzle_type: text('puzzle_type').notNull().default('3x3'),
  time_ms: int('time_ms').notNull(),
  is_dnf: int('is_dnf', { mode: 'boolean' }).notNull().default(false),
  created_at: int('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
});

export const customAlgorithms = sqliteTable('custom_algorithms', {
  id: int('id').primaryKey({ autoIncrement: true }),
  case_id: text('case_id').notNull(),
  puzzle_type: text('puzzle_type').notNull().default('3x3'),
  moves: text('moves').notNull(),
  name: text('name'),
  created_at: int('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export type PracticeListRow = typeof practiceList.$inferSelect;
export type SolveHistoryRow = typeof solveHistory.$inferSelect;
export type CustomAlgorithmRow = typeof customAlgorithms.$inferSelect;
export type SettingsRow = typeof settings.$inferSelect;
