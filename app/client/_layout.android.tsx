import { MaterialIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, View } from 'react-native';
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
        tabBarItemStyle: { borderRadius: 18, marginHorizontal: 3, marginVertical: 5 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', tabBarIcon: ({ color, focused }) => (
        <View style={[styles.androidIcon, focused && { backgroundColor: theme.primarySoft }]}>
          <MaterialIcons name="home-filled" size={20} color={String(color)} />
        </View>
      ) }} />
      <Tabs.Screen name="explore" options={{ title: 'Explorar', tabBarIcon: ({ color, focused }) => (
        <View style={[styles.androidIcon, focused && { backgroundColor: theme.primarySoft }]}>
          <MaterialIcons name="search" size={20} color={String(color)} />
        </View>
      ) }} />
      <Tabs.Screen name="bookings" options={{ title: 'Pedidos', tabBarIcon: ({ color, focused }) => (
        <View style={[styles.androidIcon, focused && { backgroundColor: theme.primarySoft }]}>
          <MaterialIcons name="receipt-long" size={20} color={String(color)} />
        </View>
      ) }} />
      <Tabs.Screen name="messages" options={{ title: 'Chat', tabBarBadge: unread > 0 ? unread : undefined, tabBarIcon: ({ color, focused }) => (
        <View style={[styles.androidIcon, focused && { backgroundColor: theme.primarySoft }]}>
          <MaterialIcons name="chat-bubble" size={20} color={String(color)} />
        </View>
      ) }} />
      <Tabs.Screen name="profile" options={{ title: 'Perfil', tabBarIcon: ({ color, focused }) => (
        <View style={[styles.androidIcon, focused && { backgroundColor: theme.primarySoft }]}>
          <MaterialIcons name="person" size={20} color={String(color)} />
        </View>
      ) }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  androidIcon: {
    width: 44,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
