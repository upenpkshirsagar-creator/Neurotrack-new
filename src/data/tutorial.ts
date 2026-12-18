import AsyncStorage from '@react-native-async-storage/async-storage';

export type TutorialId = 'pattern' | 'colorclash' | 'numberorder' | 'echo' | 'memorytest' | 'wordsearch' | 'oddone' | 'sentence' | 'pairs';

const key = (id: TutorialId) => `neurotrack:tut:${id}`;

export async function hasSeenTutorial(id: TutorialId) {
  try {
    return (await AsyncStorage.getItem(key(id))) === '1';
  } catch {
    return false;
  }
}

export function markTutorialSeen(id: TutorialId) {
  return AsyncStorage.setItem(key(id), '1').catch(() => {});
}

export async function resetTutorials() {
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith('neurotrack:tut:')));
}
