import React, { useState } from 'react';
import { View, Pressable, TextInput, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useAuth, signIn, signUp, resetPassword, signOut, deleteAccount, syncNow } from '../src/sync';
import { serverConfigured } from '../src/supabase';
import { Screen, Title, Section, Tx, Button, Row } from '../src/ui';
import { C, F } from '../src/theme';

const ago = (t: number | null) => { if (!t) return 'Not yet'; const s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'Just now' : s < 3600 ? `${Math.round(s / 60)} min ago` : new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };

function Field({ value, onChange, placeholder, secure }: { value: string; onChange: (s: string) => void; placeholder: string; secure?: boolean }) {
  return (
    <View style={{ borderWidth: 1, borderColor: C.line, height: 52, justifyContent: 'center', paddingHorizontal: 14, marginTop: 12 }}>
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.muted} secureTextEntry={secure} autoCapitalize="none" autoCorrect={false}
        keyboardType={secure ? 'default' : 'email-address'} textContentType={secure ? 'password' : 'emailAddress'} style={{ color: C.ink, fontFamily: F.sansLight, fontSize: 15 }} />
    </View>
  );
}

export default function Account() {
  const { user, status, lastSync, error } = useAuth();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState(''); const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const run = async (fn: () => Promise<void>) => { setBusy(true); setMsg(''); try { await fn(); } catch (e: any) { setMsg(e?.message ?? 'Something went wrong'); } setBusy(false); };

  if (!serverConfigured()) return (
    <Screen back="Profile"><Title>Account</Title><Tx s="desc" style={{ marginTop: 24 }}>Accounts need the app’s server. Add the Supabase URL and anon key to .env, then restart.</Tx></Screen>
  );

  if (user) return (
    <Screen back="Profile">
      <Title sub={user.email ?? ''}>Account</Title>
      <Section label="Sync" />
      <Row title="Last synced" value={status === 'syncing' ? 'Syncing…' : ago(lastSync)} caption={status === 'error' ? error : 'Logbook, custom foods, favorites, targets and preferences'} />
      <Row title="Sync now" chevron onPress={() => syncNow()} divider={false} />
      <Section label="Account" />
      <Row title="Sign out" caption="Your data stays on this phone" chevron onPress={() => run(signOut)} />
      {!confirmDelete ? (
        <Row title="Delete account" caption="Removes your account and synced data" onPress={() => setConfirmDelete(true)} divider={false} />
      ) : (
        <View style={{ paddingVertical: 16 }}>
          <Tx s="body">This permanently deletes your account and everything synced to it. Data on this phone stays until you delete the app.</Tx>
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <Button label="Cancel" onPress={() => setConfirmDelete(false)} style={{ flex: 1 }} />
            <Button label="Delete" onPress={() => run(async () => { await deleteAccount(); setConfirmDelete(false); router.back(); })} style={{ flex: 1, borderColor: C.accent }} />
          </View>
        </View>
      )}
      {busy ? <ActivityIndicator color={C.muted} style={{ marginTop: 16 }} /> : null}
      {msg ? <Tx s="desc" style={{ marginTop: 12, color: C.accent }}>{msg}</Tx> : null}
    </Screen>
  );

  return (
    <Screen back="Profile">
      <Title sub="Back up your logbook and use it on more than one phone">{mode === 'in' ? 'Sign in' : 'Create account'}</Title>
      <View style={{ marginTop: 12 }}>
        <Field value={email} onChange={setEmail} placeholder="Email" />
        <Field value={pw} onChange={setPw} placeholder={mode === 'up' ? 'Password (at least 6 characters)' : 'Password'} secure />
      </View>
      {msg ? <Tx s="desc" style={{ marginTop: 12, color: msg.startsWith('Check') ? C.ink : C.accent }}>{msg}</Tx> : null}
      <Button label={busy ? '…' : mode === 'in' ? 'Sign in' : 'Create account'} onPress={() => run(async () => {
        if (!email.includes('@') || pw.length < 6) throw new Error('Enter your email and a password of at least 6 characters.');
        if (mode === 'in') { await signIn(email, pw); router.back(); }
        else { const r = await signUp(email, pw); if (r === 'signed-in') router.back(); else setMsg('Check your email for a confirmation link, then come back and sign in.'); }
      })} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 }}>
        <Pressable onPress={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(''); }}><Tx s="label" style={{ color: C.ink }}>{mode === 'in' ? 'Create an account →' : 'I have an account →'}</Tx></Pressable>
        {mode === 'in' ? <Pressable onPress={() => run(async () => { if (!email.includes('@')) throw new Error('Enter your email first.'); await resetPassword(email); setMsg('Check your email for a reset link.'); })}><Tx s="label">Forgot password</Tx></Pressable> : null}
      </View>
      <Tx s="desc" style={{ marginTop: 32 }}>Everything you’ve logged on this phone is kept and uploaded when you sign in.</Tx>
    </Screen>
  );
}
