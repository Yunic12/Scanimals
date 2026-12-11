import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, shadow } from '../../constants/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const icon = (on: IconName, off: IconName) =>
  ({ color, focused }: { color: string; focused: boolean }) => <Ionicons name={focused ? on : off} size={24} color={color} />;

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: C.card, borderTopWidth: 0, height: 70, paddingBottom: 10, paddingTop: 8, ...shadow },
        tabBarActiveTintColor: C.pri,
        tabBarInactiveTintColor: '#6b7f74',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '800' },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: icon('home', 'home-outline') }} />
      <Tabs.Screen name="feed" options={{ title: 'Feed', tabBarIcon: icon('play-circle', 'play-circle-outline') }} />
      <Tabs.Screen name="health" options={{ title: 'Health', tabBarIcon: icon('medkit', 'medkit-outline') }} />
      <Tabs.Screen name="alerts" options={{ title: 'Alerts', tabBarIcon: icon('notifications', 'notifications-outline') }} />
      <Tabs.Screen name="profile" options={{ title: 'Me', tabBarIcon: icon('person', 'person-outline') }} />
    </Tabs>
  );
}
