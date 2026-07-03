import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { db } from './client';
import migrations from '../../drizzle/migrations';

/** Native: run Drizzle migrations against the SQLite database. */
export function useDbReady(): { ready: boolean; error: Error | undefined } {
  const { success, error } = useMigrations(db, migrations);
  return { ready: success, error };
}
