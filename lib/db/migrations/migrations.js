// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo
// SQL inlined to avoid Metro .sql resolution issues

import journal from './meta/_journal.json';

const m0000 = `CREATE TABLE \`custom_algorithms\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`case_id\` text NOT NULL,
	\`puzzle_type\` text DEFAULT '3x3' NOT NULL,
	\`moves\` text NOT NULL,
	\`name\` text,
	\`created_at\` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE \`practice_list\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`case_id\` text NOT NULL,
	\`puzzle_type\` text DEFAULT '3x3' NOT NULL,
	\`selected_alg_id\` text,
	\`sort_order\` integer DEFAULT 0 NOT NULL,
	\`added_at\` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE \`settings\` (
	\`key\` text PRIMARY KEY NOT NULL,
	\`value\` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE \`solve_history\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`case_id\` text NOT NULL,
	\`puzzle_type\` text DEFAULT '3x3' NOT NULL,
	\`time_ms\` integer NOT NULL,
	\`is_dnf\` integer DEFAULT false NOT NULL,
	\`created_at\` integer NOT NULL
);`;

export default {
  journal,
  migrations: {
    m0000
  }
}
