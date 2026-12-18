import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { PlatformPressable } from '@react-navigation/elements';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../theme';
import { nativeDriver } from '../components/ui';
import BrainMark from '../components/BrainMark';
import { useT } from '../i18n';
import type { RootStackParamList, TabParamList } from './types';

import SplashScreen from '../screens/SplashScreen';
import OnboardingScreen from '../screens/onboarding/OnboardingScreen';
import SaveProgressScreen from '../screens/auth/SaveProgressScreen';
import PhoneScreen from '../screens/auth/PhoneScreen';
import OtpScreen from '../screens/auth/OtpScreen';
import AllSetScreen from '../screens/auth/AllSetScreen';
import WelcomeScreen from '../screens/auth/WelcomeScreen';
import NameScreen from '../screens/onboarding/NameScreen';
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
import PairsIntroScreen from '../screens/pairs/PairsIntroScreen';
import PairsGameScreen from '../screens/pairs/PairsGameScreen';
import WordSearchIntroScreen from '../screens/wordsearch/WordSearchIntroScreen';
import WordSearchGameScreen from '../screens/wordsearch/WordSearchGameScreen';
import OddOneOutIntroScreen from '../screens/language/OddOneOutIntroScreen';
import OddOneOutGameScreen from '../screens/language/OddOneOutGameScreen';
import SentenceIntroScreen from '../screens/language/SentenceIntroScreen';
import SentenceGameScreen from '../screens/language/SentenceGameScreen';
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
const PairsGame = withTutorial('pairs', PairsGameScreen);
const WordSearchGame = withTutorial('wordsearch', WordSearchGameScreen);
const OddOneOutGame = withTutorial('oddone', OddOneOutGameScreen);
const SentenceGame = withTutorial('sentence', SentenceGameScreen);

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const ICON = 22;
const TAB_ICONS: Record<keyof TabParamList, (color: string) => React.ReactNode> = {
  Home: (c) => <Ionicons name="home-outline" size={ICON} color={c} />,
  Insights: (c) => <MaterialCommunityIcons name="chart-line-variant" size={ICON} color={c} />,
  Test: (c) => <BrainMark size={ICON + 1} color={c} />,
  Profile: (c) => <Ionicons name="person-outline" size={ICON} color={c} />,
};

/** Tab icon with a soft pill that fades in behind it when the tab is active. */
function TabIcon({ name, color, focused }: { name: keyof TabParamList; color: string; focused: boolean }) {
  const v = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: focused ? 1 : 0, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: nativeDriver }).start();
  }, [focused, v]);
  return (
    <View style={{ width: 52, height: 30, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 15, backgroundColor: colors.primarySoft,
          opacity: v, transform: [{ scaleX: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
        }}
      />
      {TAB_ICONS[name](color)}
    </View>
  );
}

function MainTabs() {
  const { t } = useT();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        animation: 'shift',
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#667085',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginTop: 2 },
        tabBarStyle: { borderTopColor: '#EEF0F4', minHeight: 64, paddingTop: 6 },
        tabBarIcon: ({ color, focused }) => <TabIcon name={route.name} color={color} focused={focused} />,
        // No ripple or dimming on press: the colour change and active pill are the feedback.
        tabBarButton: (props) => <PlatformPressable {...props} android_ripple={{ color: 'transparent' }} pressOpacity={1} />,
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
      <Stack.Screen name="Name" component={NameScreen} />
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
      <Stack.Screen name="PairsIntro" component={PairsIntroScreen} />
      <Stack.Screen name="PairsGame" component={PairsGame} options={game} />
      <Stack.Screen name="WordSearchIntro" component={WordSearchIntroScreen} />
      <Stack.Screen name="WordSearchGame" component={WordSearchGame} options={game} />
      <Stack.Screen name="OddOneOutIntro" component={OddOneOutIntroScreen} />
      <Stack.Screen name="OddOneOutGame" component={OddOneOutGame} options={game} />
      <Stack.Screen name="SentenceIntro" component={SentenceIntroScreen} />
      <Stack.Screen name="SentenceGame" component={SentenceGame} options={game} />
      <Stack.Screen name="SpeechIntro" component={SpeechIntroScreen} />
      <Stack.Screen name="MicPermission" component={MicPermissionScreen} />
      <Stack.Screen name="SpeechTest" component={SpeechTestScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="SpeechResults" component={SpeechResultsScreen} options={{ gestureEnabled: false }} />
    </Stack.Navigator>
  );
}
