import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Field, Chip } from '../../components/UI';
import { C, R, shadow } from '../../constants/theme';
import { useApp } from '../../context/AppContext';

export default function AuthScreen() {
  const ins = useSafeAreaInsets();
  const router = useRouter();
  const { login } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false); // 👈 Loading state

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing Fields', 'Please enter both email and password.');
      return;
    }

    setIsLoading(true); // 👈 Show loading screen
    setTimeout(async () => {
      const success = await login(email, password);
      setIsLoading(false); // 👈 Hide loading screen

      if (success) {
        router.replace('/(tabs)/home');
      } else {
        Alert.alert('Login Failed', 'Invalid email or password. Try sarah@scanimals.com / password123 or create a new account.');
      }
    }, 600); // Slight delay for smooth loading animation
  };

  const handleDemoLogin = async () => {
    setIsLoading(true);
    setTimeout(async () => {
      const success = await login('sarah@scanimals.com', 'password123');
      setIsLoading(false);
      if (success) {
        router.replace('/(tabs)/home');
      }
    }, 600);
  };

  // Immersive Loading Screen Overlay
  if (isLoading) {
    return (
      <View style={[s.body, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={C.pri} />
        <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink, marginTop: 16 }}>Signing in to Scanimals...</Text>
        <Text style={{ fontSize: 13, color: C.ink2, marginTop: 4 }}>Loading your secure pet pass & community radar</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[s.scroll, { paddingTop: ins.top + 28, paddingBottom: ins.bottom + 24 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={s.hero}>
          <Image source={require('../../assets/icon.png')} style={[s.logo, shadow]} />
          <Text style={s.h1}>Scanimals</Text>
          <Text style={s.sub}>A digital ID, a safety net and a community for your pet.</Text>
          <Chip t="🛡️ SafeNet protected" />
        </View>

        <View style={[s.card, shadow]}>
          <Text style={s.cardTitle}>Welcome back</Text>
          <Field label="Email" placeholder="you@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <Field label="Password" placeholder="••••••••" value={password} onChangeText={setPassword} secureTextEntry />
          <Pressable style={s.forgotRow} onPress={() => router.push('/(auth)/forgot-password')} hitSlop={10}>
            <Text style={s.forgotTxt}>Forgot password?</Text>
          </Pressable>
          <Btn kind="tint" t="Sign in" onPress={handleLogin} />

          <View style={s.orRow}><View style={s.line} /><Text style={s.orTxt}>or</Text><View style={s.line} /></View>

          <Btn kind="out" t="🚀 Try the demo account" onPress={handleDemoLogin} />
        </View>

        <Pressable onPress={() => router.replace('/(auth)/setup')} style={s.signupRow} hitSlop={10}>
          <Text style={s.sub}>New to Scanimals? <Text style={s.forgotTxt}>Create an account</Text></Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  body: { padding: 20, gap: 14, backgroundColor: C.bg, flex: 1, justifyContent: 'center' },
  scroll: { paddingHorizontal: 20, gap: 20, flexGrow: 1, justifyContent: 'center' },
  hero: { alignItems: 'center', gap: 8 },
  logo: { width: 96, height: 96, borderRadius: 28 },
  h1: { fontSize: 38, lineHeight: 44, fontWeight: '900', color: C.ink, letterSpacing: -0.5 },
  sub: { fontSize: 14, lineHeight: 20, color: C.ink2, textAlign: 'center' },
  card: { backgroundColor: C.card, borderRadius: R.card, padding: 20, gap: 14 },
  cardTitle: { fontSize: 20, fontWeight: '800', color: C.ink },
  forgotRow: { alignSelf: 'flex-end', minHeight: 24, justifyContent: 'center' },
  forgotTxt: { fontSize: 13, fontWeight: '800', color: C.pri },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { flex: 1, height: 1, backgroundColor: C.line },
  orTxt: { fontSize: 12, color: C.ink2, fontWeight: '700' },
  signupRow: { alignItems: 'center', minHeight: 44, justifyContent: 'center' },
});
