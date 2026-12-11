import React, { useRef, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, Alert, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Field, Chip } from '../../components/UI';
import { C, R, shadow } from '../../constants/theme';
import { useApp } from '../../context/AppContext';

type Step = 'email' | 'code' | 'new' | 'done';

export default function ForgotPasswordScreen() {
  const ins = useSafeAreaInsets();
  const router = useRouter();
  const { accountExists, resetPassword } = useApp();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const sent = useRef(String(Math.floor(100000 + Math.random() * 900000)));

  const sendCode = () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return Alert.alert('Invalid email', 'Enter the email you registered with.');
    sent.current = String(Math.floor(100000 + Math.random() * 900000));
    // No email server in this local build, so the code is shown here. A real app would email it.
    if (accountExists(email)) Alert.alert('Demo: your reset code', `${sent.current}\n\n(A real app would send this by email.)`);
    else Alert.alert('Check your inbox', 'If an account exists for that email, a reset code has been sent.');
    setStep('code');
  };

  const checkCode = () => {
    if (code.trim() !== sent.current) return Alert.alert('Wrong code', 'That code does not match. Try again or request a new one.');
    setStep('new');
  };

  const savePassword = async () => {
    if (pw.length < 8) return Alert.alert('Password too short', 'Use at least 8 characters.');
    if (pw !== pw2) return Alert.alert("Passwords don't match", 'Retype both fields.');
    const ok = await resetPassword(email, pw);
    if (!ok) return Alert.alert('Could not reset', 'No account was found for that email.');
    setStep('done');
  };

  const titles: Record<Step, string> = { email: 'Forgot password?', code: 'Enter your code', new: 'Create a new password', done: 'Password updated' };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[s.body, { paddingTop: ins.top + 20, paddingBottom: ins.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <View style={s.topRow}>
          <Pressable style={s.backBtn} onPress={() => (step === 'email' || step === 'done' ? router.replace('/(auth)') : setStep('email'))} hitSlop={10}>
            <Text style={s.backTxt}>← Back</Text>
          </Pressable>
          <Chip t="🔑 Password recovery" />
        </View>

        <Text style={s.h1}>{titles[step]}</Text>
        {step === 'email' && <Text style={s.sub}>Enter your account email and we'll send a 6-digit code.</Text>}
        {step === 'code' && <Text style={s.sub}>Enter the 6-digit code for {email.trim()}.</Text>}
        {step === 'new' && <Text style={s.sub}>Choose a new password with at least 8 characters.</Text>}

        <View style={[s.card, shadow]}>
          {step === 'email' && (<>
            <Field label="Email" placeholder="you@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            <Btn kind="tint" t="Send reset code" onPress={sendCode} />
          </>)}
          {step === 'code' && (<>
            <Field label="Verification code" placeholder="000000" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} />
            <Btn kind="tint" t="Verify code" onPress={checkCode} />
            <Btn kind="out" t="Resend code" onPress={sendCode} />
          </>)}
          {step === 'new' && (<>
            <Field label="New password" placeholder="At least 8 characters" value={pw} onChangeText={setPw} secureTextEntry />
            <Field label="Confirm new password" placeholder="Repeat password" value={pw2} onChangeText={setPw2} secureTextEntry />
            <Btn kind="tint" t="Save new password" onPress={savePassword} />
          </>)}
          {step === 'done' && (<>
            <Text style={{ fontSize: 44, textAlign: 'center' }}>✅</Text>
            <Text style={s.sub}>Your password was changed. Log in with your new password.</Text>
            <Btn kind="tint" t="Back to log in" onPress={() => router.replace('/(auth)')} />
          </>)}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  body: { padding: 20, gap: 16, flexGrow: 1 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { minHeight: 44, justifyContent: 'center' },
  backTxt: { color: C.pri, fontWeight: '800', fontSize: 14 },
  h1: { fontSize: 28, lineHeight: 34, fontWeight: '900', color: C.ink, letterSpacing: -0.3 },
  sub: { fontSize: 14, lineHeight: 20, color: C.ink2 },
  card: { backgroundColor: C.card, borderRadius: R.card, padding: 20, gap: 14 },
});
