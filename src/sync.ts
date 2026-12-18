// Accounts and sync. Signed in, your logbook, custom foods, favorites, targets and preferences are
// saved to your Supabase project and merged across phones:
//   - each day merges on its own: whichever phone changed that day last wins
//   - custom foods merge one by one; a deleted food stays deleted
//   - targets, macro split, preferences, favorites and the shopping list come from whichever phone changed them last
// Demo days created on first launch are never uploaded.
import { AppState } from 'react-native';
import { create } from 'zustand';
import type { User } from '@supabase/supabase-js';
import { supabase, callFunction } from './supabase';
import { useApp } from './store';
import { registerFood } from './data/foods';
import { deriveFood } from './scoring';

type Status = 'idle' | 'syncing' | 'synced' | 'error';
export const useAuth = create<{ user: User | null; ready: boolean; status: Status; lastSync: number | null; error: string }>(() => ({ user: null, ready: false, status: 'idle', lastSync: null, error: '' }));

const SETTINGS = ['targets', 'split', 'exercise', 'prefs', 'favorites', 'list', 'devices', 'profile', 'onboarded'] as const;
type Doc = { v: 1; days: any; stamps: Record<string, number>; customFoods: any } & Record<(typeof SETTINGS)[number], any>;

// ---------- change stamps ----------
let applying = false; // true while merging remote data in, so merged changes aren't re-stamped as local edits
function watchChanges() {
  return useApp.subscribe((s, p) => {
    if (applying) return;
    const stamps = { ...s.stamps }; let changed = false; const now = Date.now();
    if (s.days !== p.days) for (const k of new Set([...Object.keys(s.days), ...Object.keys(p.days)])) if (s.days[k] !== p.days[k]) { stamps[k] = now; changed = true; }
    if (s.customFoods !== p.customFoods) {
      for (const id of new Set([...Object.keys(s.customFoods), ...Object.keys(p.customFoods)])) {
        if (s.customFoods[id] === p.customFoods[id]) continue;
        stamps[s.customFoods[id] ? `cf:${id}` : `del:${id}`] = now; changed = true;
      }
    }
    if (SETTINGS.some((k) => (s as any)[k] !== (p as any)[k])) { stamps.__settings = now; changed = true; }
    if (changed) { useApp.setState({ stamps }); schedulePush(); }
  });
}

// ---------- merge ----------
function localDoc(): Doc {
  const s = useApp.getState();
  const days: any = {}; // only days someone actually edited (demo days have no stamp)
  for (const [k, d] of Object.entries(s.days)) if (s.stamps[k]) days[k] = d;
  return { v: 1, days, stamps: s.stamps, customFoods: s.customFoods, ...Object.fromEntries(SETTINGS.map((k) => [k, (s as any)[k]])) } as Doc;
}

export function mergeDocs(local: Doc, remote: Doc, localAll: Record<string, any>): { days: any; customFoods: any; stamps: Record<string, number>; settings: Partial<Doc> | null } {
  const ls = local.stamps || {}, rs = remote.stamps || {};
  const stamps: Record<string, number> = { ...ls };
  const days: any = { ...localAll };
  for (const [k, d] of Object.entries(remote.days || {})) if ((rs[k] || 0) > (ls[k] || 0)) { days[k] = d; stamps[k] = rs[k]; }
  const customFoods: any = { ...local.customFoods };
  for (const [id, f] of Object.entries(remote.customFoods || {})) if ((rs[`cf:${id}`] || 0) > Math.max(ls[`cf:${id}`] || 0, ls[`del:${id}`] || 0)) { customFoods[id] = f; stamps[`cf:${id}`] = rs[`cf:${id}`]; }
  for (const [k, t] of Object.entries(rs)) if (k.startsWith('del:') && t > (ls[`cf:${k.slice(4)}`] || 0) && t > (ls[k] || 0)) { delete customFoods[k.slice(4)]; stamps[k] = t; }
  const settings = (rs.__settings || 0) > (ls.__settings || 0) ? Object.fromEntries(SETTINGS.map((k) => [k, (remote as any)[k]]).filter(([, v]) => v != null)) : null;
  if (settings) stamps.__settings = rs.__settings;
  return { days, customFoods, stamps, settings };
}

async function pull() {
  const u = useAuth.getState().user; if (!supabase || !u) return;
  const { data, error } = await supabase.from('user_state').select('state').eq('user_id', u.id).maybeSingle();
  if (error) throw error;
  if (!data?.state) return;
  const s = useApp.getState();
  const m = mergeDocs(localDoc(), data.state as Doc, s.days);
  applying = true;
  try {
    Object.values(m.customFoods).forEach((f: any) => registerFood(deriveFood(f)));
    useApp.setState({ days: m.days, customFoods: m.customFoods, stamps: m.stamps, ...(m.settings ?? {}) });
  } finally { applying = false; }
}

async function push() {
  const u = useAuth.getState().user; if (!supabase || !u) return;
  const { error } = await supabase.from('user_state').upsert({ user_id: u.id, state: localDoc(), updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function syncNow() {
  if (!useAuth.getState().user) return;
  useAuth.setState({ status: 'syncing', error: '' });
  try { await pull(); await push(); useAuth.setState({ status: 'synced', lastSync: Date.now() }); }
  catch (e: any) { useAuth.setState({ status: 'error', error: e?.message ?? 'Sync failed' }); }
}
let timer: ReturnType<typeof setTimeout> | null = null;
function schedulePush() {
  if (!useAuth.getState().user) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(async () => {
    useAuth.setState({ status: 'syncing' });
    try { await push(); useAuth.setState({ status: 'synced', lastSync: Date.now(), error: '' }); }
    catch (e: any) { useAuth.setState({ status: 'error', error: e?.message ?? 'Sync failed' }); }
  }, 2000);
}

// ---------- accounts ----------
export async function signIn(email: string, password: string) {
  if (!supabase) throw new Error('Accounts need the app’s server to be set up.');
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(error.message);
}
export async function signUp(email: string, password: string): Promise<'signed-in' | 'confirm-email'> {
  if (!supabase) throw new Error('Accounts need the app’s server to be set up.');
  const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
  if (error) throw new Error(error.message);
  return data.session ? 'signed-in' : 'confirm-email';
}
export async function resetPassword(email: string) {
  if (!supabase) return;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
  if (error) throw new Error(error.message);
}
// Signing out keeps everything on this phone; it just stops syncing
export async function signOut() { await supabase?.auth.signOut(); }
export async function deleteAccount() {
  await callFunction('delete-account', {});
  await supabase?.auth.signOut();
}

export function startSync() {
  if (!supabase) { useAuth.setState({ ready: true }); return () => {}; }
  const unwatch = watchChanges();
  supabase.auth.getSession().then(({ data }) => { useAuth.setState({ user: data.session?.user ?? null, ready: true }); if (data.session) syncNow(); });
  const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
    const before = useAuth.getState().user?.id;
    useAuth.setState({ user: session?.user ?? null, ready: true, ...(session ? {} : { status: 'idle' as Status, lastSync: null }) });
    if (session && session.user.id !== before) syncNow();
  });
  const app = AppState.addEventListener('change', (st) => { if (st === 'active') syncNow(); });
  return () => { unwatch(); sub.subscription.unsubscribe(); app.remove(); };
}
