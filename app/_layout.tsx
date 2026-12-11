import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from '../context/AppContext';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { C } from '../constants/theme';
import StateInspector from '../components/StateInspector'; // 👈 Import state inspector
import { initNotifications } from '../utils/reminders';
import ErrorBoundary from '../components/ErrorBoundary';

initNotifications();

// Developer tool: flip to true to show the live state inspector.
const SHOW_INSPECTOR = false;

function RootNav() {
  const { loading, isAuthenticated } = useApp();

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={C.pri} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {!isAuthenticated ? (
        <Stack.Screen name="(auth)" />
      ) : (
        <>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="finder-view" />
          <Stack.Screen name="showcase" />
          <Stack.Screen name="pet-profile" />
        </>
      )}
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AppProvider>
      <StatusBar style="dark" />
      <ErrorBoundary>
        <RootNav />
      </ErrorBoundary>
      {SHOW_INSPECTOR && <StateInspector />}
    </AppProvider>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.bg },
});