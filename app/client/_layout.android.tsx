import { MaterialIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDuChef } from '@/src/store/DuChefContext';
import { getPremiumTheme } from '@/src/premium/tokens';

export default function ClientAndroidTabsLayout() {
  const { palette, conversations, userProfile } = useDuChef();
  const theme = getPremiumTheme(palette.mode);
  const insets = useSafeAreaInsets();
  const unread = conversations
    .filter((conversation) => conversation.clientName === userProfile.name)
    .reduce((acc, conversation) => acc + conversation.unreadCount, 0);
  const bottom = Math.max(insets.bottom, 10);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: {
          height: 64 + bottom,
          paddingTop: 7,
          paddingBottom: bottom,
          backgroundColor: theme.surfaceElevated,
          borderTopWidth: 0,
          elevation: 12,
        },
        tabBarItemStyle: { borderRadius: 18, marginHorizontal: 3 },
        tabBarActiveBackgroundColor: theme.primarySoft,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', tabBarIcon: ({ color, size }) => <MaterialIcons name="home-filled" size={size} color={String(color)} /> }} />
      <Tabs.Screen name="explore" options={{ title: 'Explorar', tabBarIcon: ({ color, size }) => <MaterialIcons name="search" size={size} color={String(color)} /> }} />
      <Tabs.Screen name="bookings" options={{ title: 'Pedidos', tabBarIcon: ({ color, size }) => <MaterialIcons name="receipt-long" size={size} color={String(color)} /> }} />
      <Tabs.Screen name="messages" options={{ title: 'Chat', tabBarBadge: unread > 0 ? unread : undefined, tabBarIcon: ({ color, size }) => <MaterialIcons name="chat-bubble" size={size} color={String(color)} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Perfil', tabBarIcon: ({ color, size }) => <MaterialIcons name="person" size={size} color={String(color)} /> }} />
    </Tabs>
  );
}
