import { openDatabaseSync } from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as schema from './schema';

export const DB_NAME = 'snapcal.db';

// A single shared connection. `enableChangeListener` lets us subscribe to
// live query updates if we want them later.
export const expoDb = openDatabaseSync(DB_NAME, { enableChangeListener: true });

export const db = drizzle(expoDb, { schema });

export type DB = typeof db;
