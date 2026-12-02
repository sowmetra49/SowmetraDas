import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const ownerId = import.meta.env.VITE_OWNER_UID?.trim().toLowerCase();
export const configured = Boolean(
  /^https:\/\/[^\s]+$/.test(url || '') &&
  key?.startsWith('sb_publishable_') &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(ownerId || '')
);
export const db = configured ? createClient(url, key, {
  auth: { persistSession: false, detectSessionInUrl: false }
}) : null;
