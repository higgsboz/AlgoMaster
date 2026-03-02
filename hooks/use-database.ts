import React, { createContext, useContext, ReactNode } from 'react';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { db } from '@/lib/db/client';
import migrations from '@/lib/db/migrations/migrations';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/theme';

const DBContext = createContext<typeof db | null>(null);

export function useDB(): typeof db {
  const ctx = useContext(DBContext);
  if (!ctx) throw new Error('useDB must be used inside <DBProvider>');
  return ctx;
}

export function DBProvider({ children }: { children: ReactNode }) {
  const { success, error } = useMigrations(db, migrations);

  if (error) {
    return React.createElement(View, { style: styles.center },
      React.createElement(Text, { style: styles.errorText }, `DB Error: ${error.message}`)
    );
  }

  if (!success) {
    return React.createElement(View, { style: styles.center },
      React.createElement(Text, { style: styles.loadingText }, 'Loading…')
    );
  }

  return React.createElement(DBContext.Provider, { value: db }, children);
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.dark.background },
  errorText: { color: Colors.dark.danger, fontSize: 14 },
  loadingText: { color: Colors.dark.textSecondary, fontSize: 14 },
});
