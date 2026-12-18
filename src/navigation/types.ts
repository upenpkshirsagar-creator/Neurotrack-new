import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

/** `tutorial: true` replays the how-to-play walkthrough before the game. */
export type GameParams = { tutorial?: boolean } | undefined;

export type TabParamList = {
  Home: undefined;
  Insights: undefined;
  Test: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  SaveProgress: undefined;
  Phone: undefined;
  Otp: { phone: string };
  AllSet: undefined;
  Welcome: undefined;
  Name: undefined;
  Main: NavigatorScreenParams<TabParamList> | undefined;
  Streak: undefined;
  MemoryTest: GameParams;
  PatternIntro: undefined;
  PatternGame: GameParams;
  ColorClashIntro: undefined;
  ColorClashGame: GameParams;
  NumberOrderIntro: undefined;
  NumberOrderGame: GameParams;
  EchoIntro: undefined;
  EchoGame: GameParams;
  PairsIntro: undefined;
  PairsGame: GameParams;
  WordSearchIntro: undefined;
  WordSearchGame: GameParams;
  OddOneOutIntro: undefined;
  OddOneOutGame: GameParams;
  SentenceIntro: undefined;
  SentenceGame: GameParams;
  GameDetail: { id: string };
  SpeechIntro: undefined;
  MicPermission: undefined;
  SpeechTest: undefined;
  SpeechResults: { resultId?: string } | undefined;
  ComingSoon: { title: string };
};

export type GameRoute = 'PatternIntro' | 'ColorClashIntro' | 'NumberOrderIntro' | 'EchoIntro' | 'WordSearchIntro' | 'OddOneOutIntro' | 'SentenceIntro' | 'PairsIntro' | 'MemoryTest' | 'SpeechIntro';

export type RootProps<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;

export type TabProps<T extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;

declare global {
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
