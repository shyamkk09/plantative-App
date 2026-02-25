import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import 'react-native-reanimated';


import { useColorScheme } from '../hooks/use-color-scheme';
import { AuthProvider, useAuth } from '../src/store/auth.store';
import { ActivityIndicator, View } from 'react-native';
import { COLORS } from '../src/constants/theme';
import { setLogoutHandler } from '../src/services/api';

function RootLayoutContent() {
  const { isLoading, token, role, logout } = useAuth();
  const colorScheme = useColorScheme();

  useEffect(() => {
    setLogoutHandler(logout);
  }, [logout]);


  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        {!token ? (
          <Stack.Screen name="(auth)/login" />
        ) : role === 'farmer' ? (
          <Stack.Screen name="(farmer)" />
        ) : (
          <Stack.Screen name="(officer)" />
        )}
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutContent />
    </AuthProvider>
  );
}
