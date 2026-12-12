export type TestInfo = {
  id: string; title: string; minutes: number; description: string;
  icon: string; tint: string; tintSoft: string; available: boolean;
};

export const TESTS: TestInfo[] = [
  { id: 'memory', title: 'Memory Test', minutes: 5, description: 'Test your short-term memory and recall ability', icon: 'grid-outline', tint: '#9B7BF3', tintSoft: '#F1ECFE', available: true },
  { id: 'pattern', title: 'Pattern Recall', minutes: 2, description: 'Watch tiles light up, then tap them back from memory', icon: 'apps-outline', tint: '#5B4DFF', tintSoft: '#E8E5FF', available: true },
  { id: 'talk', title: 'Talk Test', minutes: 5, description: 'Assess your speech and fluency', icon: 'mic-outline', tint: '#7B4DF3', tintSoft: '#F1ECFE', available: true },
  { id: 'attention', title: 'Attention Test', minutes: 5, description: 'Evaluate your focus and sustained attention', icon: 'alert-circle-outline', tint: '#12B76A', tintSoft: '#E7F8EF', available: false },
  { id: 'reaction', title: 'Reaction Test', minutes: 5, description: 'Check your response time and reflexes', icon: 'timer-outline', tint: '#F79009', tintSoft: '#FFF3E2', available: false },
  { id: 'language', title: 'Language Test', minutes: 5, description: 'Assess your vocabulary and language skills', icon: 'chatbubble-ellipses-outline', tint: '#1F6BFF', tintSoft: '#E8F0FF', available: false },
];

export type MemoryItem = { id: string; emoji: string; label: string };

export const MEMORY_POOL: MemoryItem[] = [
  { id: 'apple', emoji: '🍎', label: 'Apple' },
  { id: 'teddy', emoji: '🧸', label: 'Teddy bear' },
  { id: 'coffee', emoji: '☕', label: 'Coffee' },
  { id: 'car', emoji: '🚗', label: 'Car' },
  { id: 'sunflower', emoji: '🌻', label: 'Sunflower' },
  { id: 'balloon', emoji: '🎈', label: 'Balloon' },
  { id: 'book', emoji: '📖', label: 'Book' },
  { id: 'clock', emoji: '🕰️', label: 'Clock' },
  { id: 'banana', emoji: '🍌', label: 'Banana' },
  { id: 'rose', emoji: '🌹', label: 'Rose' },
  { id: 'kite', emoji: '🪁', label: 'Kite' },
  { id: 'orange', emoji: '🍊', label: 'Orange' },
  { id: 'umbrella', emoji: '☂️', label: 'Umbrella' },
  { id: 'guitar', emoji: '🎸', label: 'Guitar' },
  { id: 'key', emoji: '🔑', label: 'Key' },
  { id: 'glasses', emoji: '👓', label: 'Glasses' },
  { id: 'bicycle', emoji: '🚲', label: 'Bicycle' },
  { id: 'cake', emoji: '🎂', label: 'Cake' },
];

export const MEMORY_CONFIG = { itemsToMemorize: 9, distractors: 3, memorizeSeconds: 120, recallSeconds: 60 };

export type SpeechQuestion = { id: string; prompt: string; seconds: number; image?: boolean };

export const SPEECH_QUESTIONS: SpeechQuestion[] = [
  { id: 'holiday', prompt: 'Tell us about\nyour favourite holiday.', seconds: 60 },
  { id: 'picture', prompt: 'Describe this picture\nin as much detail as you can.', image: true, seconds: 60 },
  { id: 'yesterday', prompt: 'What did you do yesterday,\nfrom morning to night?', seconds: 60 },
  { id: 'animals', prompt: 'Name as many animals\nas you can.', seconds: 60 },
];

export const SPEECH_METRICS = ['Speech clarity', 'Speaking speed', 'Vocabulary', 'Pauses', 'Fluency'];

export const SEED_DOMAIN_SCORES = { attention: 75, reaction: 48, language: 88 };

export const SEED_HISTORY = {
  week: [62, 68, 70, 66, 74, 78, 80],
  month: [58, 64, 71, 80],
  quarter: [55, 67, 80],
};
