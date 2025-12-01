import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Create a Supabase client for client-side operations
 * This client will be used with Clerk's session token
 */
export const createSupabaseClient = (sessionToken?: string) => {
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: sessionToken
        ? {
            Authorization: `Bearer ${sessionToken}`,
          }
        : {},
    },
  });
};
