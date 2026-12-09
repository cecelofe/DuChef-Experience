import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { useWindowDimensions } from 'react-native';
import { useDuChef } from '@/src/store/DuChefContext';
import { getPremiumTheme } from '@/src/premium/tokens';
import { WebClientTabBar } from '@/src/premium/WebClientTabBar';

export default function ClientWebTabsLayout() {
  const { palette, conversations, userProfile } = useDuChef();
  const theme = getPremiumTheme(palette.mode);
  const { width } = useWindowDimensions();
  const desktop = width >= 980;
  const unread = conversations
    .filter((conversation) => conversation.clientName === userProfile.name)
    .reduce((acc, conversation) => acc + conversation.unreadCount, 0);

  return (
    <Tabs
      tabBar={(props) => <WebClientTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarPosition: desktop ? 'left' : 'bottom',
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarLabelPosition: desktop ? 'beside-icon' : 'below-icon',
        tabBarStyle: desktop
          ? {
              backgroundColor: theme.surfaceElevated,
              borderRightWidth: 0,
              width: 208,
              paddingTop: 28,
              paddingBottom: 24,
              paddingHorizontal: 12,
            }
          : {
              backgroundColor: theme.surfaceElevated,
              borderTopWidth: 0,
              height: 66,
              paddingTop: 6,
              paddingBottom: 8,
              elevation: 10,
            },
        tabBarItemStyle: desktop
          ? { flexDirection: 'row', justifyContent: 'flex-start', height: 48, borderRadius: 16, marginVertical: 2, paddingHorizontal: 12 }
          : undefined,
        tabBarLabelStyle: { fontSize: desktop ? 14 : 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'home' : 'home-outline'} size={20} color={String(color)} /> }} />
      <Tabs.Screen name="explore" options={{ title: 'Explorar', tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'search' : 'search-outline'} size={20} color={String(color)} /> }} />
      <Tabs.Screen name="bookings" options={{ title: 'Pedidos', tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'bag' : 'bag-outline'} size={20} color={String(color)} /> }} />
      <Tabs.Screen name="messages" options={{ title: 'Chat', tabBarBadge: unread > 0 ? unread : undefined, tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'chatbubble' : 'chatbubble-outline'} size={19} color={String(color)} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Perfil', tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'person' : 'person-outline'} size={20} color={String(color)} /> }} />
    </Tabs>
  );
}
