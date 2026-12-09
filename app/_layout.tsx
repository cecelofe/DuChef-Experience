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
import { ActivityIndicator, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastBanner } from '@/src/components/ui/CleanPrimitives';
import { CartProvider } from '@/src/store/CartContext';
import { DemoDataProvider } from '@/src/store/DemoDataContext';
import { DemoRuntimeProvider } from '@/src/store/DemoRuntimeContext';
import { DuChefProvider, useDuChef } from '@/src/store/DuChefContext';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync().catch(() => {});

function AppNavigator() {
  const { palette, themeMode, hydrated } = useDuChef();

  // Wait for AsyncStorage hydration before mounting interactive screens. This
  // prevents the demo UI from flashing default data and losing early taps while
  // the persisted marketplace state is being rehydrated.
  if (!hydrated) {
    return (
      <View
        style={{ flex: 1, backgroundColor: palette.background, alignItems: 'center', justifyContent: 'center' }}
      >
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.background },
          // Web screen transitions can briefly overlay the first interaction;
          // keep navigation instant there while native retains a soft fade.
          animation: Platform.OS === 'web' ? 'none' : 'fade',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="client" />
        <Stack.Screen name="pro" />
        <Stack.Screen name="admin/index" />
        <Stack.Screen name="find-chef" />
        <Stack.Screen name="chef/[id]" />
        <Stack.Screen name="experience/[id]" />
        <Stack.Screen name="booking/new" />
        <Stack.Screen name="booking/[id]" />
        <Stack.Screen name="chat/[id]" />
        <Stack.Screen name="live/[bookingId]" />
        <Stack.Screen name="help" />
        <Stack.Screen name="demo-center" />
        <Stack.Screen name="kitchen" />
        <Stack.Screen name="cart" />
        <Stack.Screen name="agora" />
        <Stack.Screen name="events" />
        <Stack.Screen name="family" />
        <Stack.Screen name="benefits" />
        <Stack.Screen name="courier" />
        <Stack.Screen name="pro-inventory" />
      </Stack>
      <ToastBanner />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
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
      <View style={{ flex: 1, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#166534" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <DuChefProvider>
        <CartProvider>
          <DemoRuntimeProvider>
            <DemoDataProvider>
              <AppNavigator />
            </DemoDataProvider>
          </DemoRuntimeProvider>
        </CartProvider>
      </DuChefProvider>
    </SafeAreaProvider>
  );
}
