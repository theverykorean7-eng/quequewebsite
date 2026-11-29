import { createClient } from '@supabase/supabase-js';

// Normalize URL in case a trailing /rest/v1/ path is provided
function normalizeSupabaseUrl(rawUrl: string): string {
  return rawUrl.trim().replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
}

const RAW_SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://hzbevijgfcbxdiqgyhnc.supabase.co';

const SUPABASE_KEY = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_kmIiazgXLy5b-XIvePiiIg_6YvhmYmM'
).trim();

export const SUPABASE_URL = normalizeSupabaseUrl(RAW_SUPABASE_URL);

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});
