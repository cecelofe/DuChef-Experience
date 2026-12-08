import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Layout } from '@/src/theme/tokens';

export default function ProTabsLayout() {
  const { palette, bookings, conversations, proSettings } = useDuChef();
  const insets = useSafeAreaInsets();
  const { isDesktop } = useResponsive();
  const pendingRequests = bookings.filter(
    (b) => b.chefId === proSettings.activeChefId && b.status === 'solicitado'
  ).length;
  const unreadMessages = conversations
    .filter((c) => c.chefId === proSettings.activeChefId)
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
          title: 'Hoje',
          tabBarBadge: pendingRequests > 0 ? pendingRequests : undefined,
          tabBarBadgeStyle: {
            backgroundColor: palette.primary,
            color: palette.primaryText,
            fontFamily: Fonts.bold,
            fontSize: 11,
          },
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'today' : 'today-outline'} size={21} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="agenda"
        options={{
          title: 'Agenda',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'calendar' : 'calendar-outline'} size={21} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="services"
        options={{
          title: 'Serviços',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'restaurant' : 'restaurant-outline'} size={21} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Mensagens',
          tabBarBadge: unreadMessages > 0 ? unreadMessages : undefined,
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
            <Ionicons name={focused ? 'person' : 'person-outline'} size={21} color={String(color)} />
          ),
        }}
      />
    </Tabs>
  );
}
