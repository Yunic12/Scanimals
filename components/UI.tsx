import React, { useState } from 'react';
import { Pressable, Text, TextInput, StyleSheet, View, TextInputProps } from 'react-native';
import * as Haptics from 'expo-haptics';
import { C, R, shadow } from '../constants/theme';

export function Btn({ t, onPress, kind = 'tint' }: { t: string; onPress: () => void; kind?: 'tint' | 'out' | 'red' }) {
  const bg = kind === 'tint' ? C.pri : kind === 'red' ? C.red : C.card;
  const color = kind === 'out' ? C.ink : '#fff';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg, borderColor: kind === 'out' ? C.line : 'transparent', opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        kind !== 'out' && shadow,
      ]}
    >
      <Text style={[s.btnTxt, { color }]}>{t}</Text>
    </Pressable>
  );
}

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#7b8a82"
        {...props}
        onFocus={(e) => { setFocus(true); props.onFocus?.(e); }}
        onBlur={(e) => { setFocus(false); props.onBlur?.(e); }}
        style={[s.input, focus && { borderColor: C.pri, backgroundColor: '#fff', borderWidth: 2 }]}
      />
    </View>
  );
}

export function Chip({ t, red }: { t: string; red?: boolean }) {
  return (
    <View style={[s.chip, red && { backgroundColor: C.redBg, borderColor: C.red }]}>
      <Text style={[s.chipTxt, red && { color: C.redInk }]}>{t}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 52, borderRadius: R.pill, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, paddingHorizontal: 20 },
  btnTxt: { fontSize: 15, fontWeight: '800', letterSpacing: 0.2 },
  label: { fontSize: 12, fontWeight: '700', color: C.ink, letterSpacing: 0.3 },
  input: { height: 50, borderRadius: R.field, borderWidth: 1, borderColor: C.line, backgroundColor: C.field, paddingHorizontal: 16, fontSize: 15, color: C.ink },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: R.pill, backgroundColor: C.mint, borderWidth: 1, borderColor: C.line, alignSelf: 'flex-start' },
  chipTxt: { fontSize: 12, fontWeight: '800', color: C.pri },
});
