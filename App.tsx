import React from 'react';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LangProvider } from './src/i18n';
import { AppProvider } from './src/state/AppContext';
import { ConfirmProvider } from './src/components/confirm';
import RootNavigator from './src/navigation/RootNavigator';
import { colors } from './src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.bg, primary: colors.primary } };

export default function App() {
  return (
    <SafeAreaProvider>
      <LangProvider>
        <AppProvider>
          <ConfirmProvider>
            <NavigationContainer theme={theme}>
              <RootNavigator />
            </NavigationContainer>
            <StatusBar style="dark" />
          </ConfirmProvider>
        </AppProvider>
      </LangProvider>
    </SafeAreaProvider>
  );
}
