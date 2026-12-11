import { createClient } from '@supabase/supabase-js';
import { sqliteDb } from './sqlite';

/**
 * Returns a configured Supabase Admin client when credentials are supplied.
 * Otherwise the app runs cleanly against the local SQLite database (`sqliteDb`).
 */
export function getSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey || process.env.DATABASE_DRIVER !== 'supabase') {
    return null;
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getActiveDatabaseMode(): 'supabase' | 'local-sqlite' {
  return getSupabaseServerClient() ? 'supabase' : 'local-sqlite';
}

// Primary repository used across all Server Components & Route Handlers
export const db = sqliteDb;
