// Supabase client for accounts and sync. Sessions are kept in AsyncStorage so you stay signed in.
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const SB_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
export const SB_ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const serverConfigured = () => !!(SB_URL && SB_ANON);

export const supabase: SupabaseClient | null = serverConfigured()
  ? createClient(SB_URL!, SB_ANON!, { auth: { storage: AsyncStorage as any, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } })
  : null;

// Call one of the app's server functions (analyze, studies, food, delete-account)
export async function callFunction<T = any>(name: string, body: unknown): Promise<T> {
  if (!serverConfigured()) throw new Error('Server isn’t set up');
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const r = await fetch(`${SB_URL}/functions/v1/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SB_ANON!, Authorization: `Bearer ${session?.access_token ?? SB_ANON}` },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j as any).error || `Server error ${r.status}`);
  return j as T;
}
