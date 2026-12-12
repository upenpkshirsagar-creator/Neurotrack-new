import React from 'react';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../theme';
import BrainMark from '../components/BrainMark';
import GoldBrain from '../components/GoldBrain';
import { View } from 'react-native';
import { useT } from '../i18n';
import type { RootStackParamList, TabParamList } from './types';

import SplashScreen from '../screens/SplashScreen';
import OnboardingScreen from '../screens/onboarding/OnboardingScreen';
import SaveProgressScreen from '../screens/auth/SaveProgressScreen';
import PhoneScreen from '../screens/auth/PhoneScreen';
import OtpScreen from '../screens/auth/OtpScreen';
import AllSetScreen from '../screens/auth/AllSetScreen';
import WelcomeScreen from '../screens/auth/WelcomeScreen';
import HomeScreen from '../screens/main/HomeScreen';
import InsightsScreen from '../screens/main/InsightsScreen';
import GamesScreen from '../screens/main/GamesScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import StreakScreen from '../screens/main/StreakScreen';
import GameDetailScreen from '../screens/main/GameDetailScreen';
import ComingSoonScreen from '../screens/main/ComingSoonScreen';
import MemoryTestScreen from '../screens/memory/MemoryTestScreen';
import PatternIntroScreen from '../screens/pattern/PatternIntroScreen';
import PatternGameScreen from '../screens/pattern/PatternGameScreen';
import ColorClashIntroScreen from '../screens/colorclash/ColorClashIntroScreen';
import ColorClashGameScreen from '../screens/colorclash/ColorClashGameScreen';
import NumberOrderIntroScreen from '../screens/numberorder/NumberOrderIntroScreen';
import NumberOrderGameScreen from '../screens/numberorder/NumberOrderGameScreen';
import EchoIntroScreen from '../screens/echo/EchoIntroScreen';
import EchoGameScreen from '../screens/echo/EchoGameScreen';
import WordSearchIntroScreen from '../screens/wordsearch/WordSearchIntroScreen';
import WordSearchGameScreen from '../screens/wordsearch/WordSearchGameScreen';
import { withTutorial } from './withTutorial';
import SpeechIntroScreen from '../screens/speech/SpeechIntroScreen';
import MicPermissionScreen from '../screens/speech/MicPermissionScreen';
import SpeechTestScreen from '../screens/speech/SpeechTestScreen';
import SpeechResultsScreen from '../screens/speech/SpeechResultsScreen';

const MemoryTest = withTutorial('memorytest', MemoryTestScreen);
const PatternGame = withTutorial('pattern', PatternGameScreen);
const ColorClashGame = withTutorial('colorclash', ColorClashGameScreen);
const NumberOrderGame = withTutorial('numberorder', NumberOrderGameScreen);
const EchoGame = withTutorial('echo', EchoGameScreen);
const WordSearchGame = withTutorial('wordsearch', WordSearchGameScreen);

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const TAB_ICONS: Record<keyof TabParamList, (color: string, size: number, focused: boolean) => React.ReactNode> = {
  Home: (c, s) => <Ionicons name="home-outline" size={s} color={c} />,
  Insights: (c, s) => <MaterialCommunityIcons name="chart-line-variant" size={s} color={c} />,
  Test: (c, s, focused) => (focused ? (
    <View style={{ width: s + 18, height: s + 10, borderRadius: (s + 10) / 2, backgroundColor: '#FFF4CC', alignItems: 'center', justifyContent: 'center' }}>
      <GoldBrain size={s + 2} sparkles={false} />
    </View>
  ) : <BrainMark size={s + 2} color={c} />),
  Profile: (c, s) => <Ionicons name="person-outline" size={s} color={c} />,
};

function MainTabs() {
  const { t } = useT();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        animation: 'shift',
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#98A2B3',
        tabBarLabelStyle: { fontSize: 12 },
        tabBarStyle: { borderTopColor: '#EEF0F4', minHeight: 64, paddingTop: 6 },
        tabBarIcon: ({ color, size, focused }) => TAB_ICONS[route.name](color, size, focused),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t('tab.home') }} />
      <Tab.Screen name="Insights" component={InsightsScreen} options={{ title: t('tab.insights') }} />
      <Tab.Screen name="Test" component={GamesScreen} options={{ title: t('tab.games') }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: t('tab.profile') }} />
    </Tab.Navigator>
  );
}

const game = { animation: 'fade_from_bottom' as const, gestureEnabled: false };

export default function RootNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Splash"
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }}
    >
      <Stack.Screen name="Splash" component={SplashScreen} options={{ animation: 'fade' }} />
      <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ animation: 'fade' }} />
      <Stack.Screen name="SaveProgress" component={SaveProgressScreen} />
      <Stack.Screen name="Phone" component={PhoneScreen} />
      <Stack.Screen name="Otp" component={OtpScreen} />
      <Stack.Screen name="AllSet" component={AllSetScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Main" component={MainTabs} options={{ animation: 'fade', gestureEnabled: false }} />
      <Stack.Screen name="Streak" component={StreakScreen} />
      <Stack.Screen name="GameDetail" component={GameDetailScreen} />
      <Stack.Screen name="ComingSoon" component={ComingSoonScreen} />
      <Stack.Screen name="MemoryTest" component={MemoryTest} options={game} />
      <Stack.Screen name="PatternIntro" component={PatternIntroScreen} />
      <Stack.Screen name="PatternGame" component={PatternGame} options={game} />
      <Stack.Screen name="ColorClashIntro" component={ColorClashIntroScreen} />
      <Stack.Screen name="ColorClashGame" component={ColorClashGame} options={game} />
      <Stack.Screen name="NumberOrderIntro" component={NumberOrderIntroScreen} />
      <Stack.Screen name="NumberOrderGame" component={NumberOrderGame} options={game} />
      <Stack.Screen name="EchoIntro" component={EchoIntroScreen} />
      <Stack.Screen name="EchoGame" component={EchoGame} options={game} />
      <Stack.Screen name="WordSearchIntro" component={WordSearchIntroScreen} />
      <Stack.Screen name="WordSearchGame" component={WordSearchGame} options={game} />
      <Stack.Screen name="SpeechIntro" component={SpeechIntroScreen} />
      <Stack.Screen name="MicPermission" component={MicPermissionScreen} />
      <Stack.Screen name="SpeechTest" component={SpeechTestScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="SpeechResults" component={SpeechResultsScreen} options={{ gestureEnabled: false }} />
    </Stack.Navigator>
  );
}
