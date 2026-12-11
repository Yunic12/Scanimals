import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Btn } from './UI';
import { C } from '../constants/theme';

// Catches a crash in any screen and shows a friendly recovery screen instead of a blank app.
export default class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.warn('Scanimals crashed:', error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={s.wrap}>
        <Text style={{ fontSize: 56 }}>🐾</Text>
        <Text style={s.h1}>Something went wrong</Text>
        <Text style={s.sub}>Your pets and records are safe. Tap below to reload the app.</Text>
        <View style={{ width: '100%' }}><Btn kind="tint" t="Reload" onPress={() => this.setState({ failed: false })} /></View>
      </View>
    );
  }
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 12 },
  h1: { fontSize: 24, fontWeight: '900', color: C.ink },
  sub: { fontSize: 14, color: C.ink2, textAlign: 'center', lineHeight: 20 },
});
