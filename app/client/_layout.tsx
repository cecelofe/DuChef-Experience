import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Layout } from '@/src/theme/tokens';

export default function ClientTabsLayout() {
  const { palette, conversations, userProfile } = useDuChef();
  const insets = useSafeAreaInsets();
  const { isDesktop } = useResponsive();
  // Only the signed-in demo client's conversations count toward the badge.
  const unreadTotal = conversations
    .filter((c) => c.clientName === userProfile.name)
    .reduce((acc, c) => acc + c.unreadCount, 0);
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 10);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarPosition: isDesktop ? 'left' : 'bottom',
        tabBarLabelPosition: isDesktop ? 'beside-icon' : 'below-icon',
        tabBarActiveTintColor: palette.primary,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarStyle: isDesktop
          ? {
              backgroundColor: palette.surface,
              borderRightColor: palette.border,
              borderRightWidth: 1,
              borderTopWidth: 0,
              width: Layout.sidebarWidth,
              minWidth: Layout.sidebarWidth,
              maxWidth: Layout.sidebarWidth,
              paddingTop: 18,
              paddingBottom: 18,
            }
          : {
              backgroundColor: palette.surface,
              borderTopColor: palette.border,
              borderTopWidth: 1,
              height: 58 + bottomPad,
              paddingTop: 6,
              paddingBottom: bottomPad,
            },
        tabBarItemStyle: isDesktop
          ? {
              flexDirection: 'row',
              justifyContent: 'flex-start',
              height: 46,
              marginHorizontal: 10,
              marginVertical: 2,
              borderRadius: 10,
            }
          : undefined,
        tabBarLabelStyle: {
          fontFamily: Fonts.semiBold,
          fontSize: isDesktop ? 13.5 : 12,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'home' : 'home-outline'} size={22} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explorar',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'search' : 'search-outline'} size={22} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: 'Pedidos',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'calendar' : 'calendar-outline'} size={20} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Chat',
          tabBarBadge: unreadTotal > 0 ? unreadTotal : undefined,
          tabBarBadgeStyle: {
            backgroundColor: palette.primary,
            color: palette.primaryText,
            fontFamily: Fonts.bold,
            fontSize: 11,
          },
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'chatbubble' : 'chatbubble-outline'} size={21} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'person' : 'person-outline'} size={22} color={String(color)} />
          ),
        }}
      />
    </Tabs>
  );
}
