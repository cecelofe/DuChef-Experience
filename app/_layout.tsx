import {
  PlayfairDisplay_400Regular,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastOverlay } from '@/src/components/ui/Primitives';
import { DuChefProvider, useDuChef } from '@/src/store/DuChefContext';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync().catch(() => {});

function AppNavigator() {
  const { palette, themeMode } = useDuChef();

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.background },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(client)" />
        <Stack.Screen name="(pro)" />
        <Stack.Screen name="admin/index" />
        <Stack.Screen name="chef/[id]" />
        <Stack.Screen name="experience/[id]" />
        <Stack.Screen name="booking/new" />
        <Stack.Screen name="booking/[id]" />
        <Stack.Screen name="chat/[id]" />
      </Stack>
      <ToastOverlay />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0F2E24', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#C9A66B" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <DuChefProvider>
        <AppNavigator />
      </DuChefProvider>
    </SafeAreaProvider>
  );
}
