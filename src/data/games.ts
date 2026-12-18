export type CategoryKey = 'all' | 'memory' | 'speech' | 'focus' | 'language';
export type SkillKey = 'memory' | 'focus' | 'working' | 'speed' | 'language' | 'speech';

export type Game = {
  id: string; title: string; description: string; category: Exclude<CategoryKey, 'all'>;
  route?: 'PatternIntro' | 'ColorClashIntro' | 'EchoIntro' | 'NumberOrderIntro' | 'WordSearchIntro' | 'OddOneOutIntro' | 'SentenceIntro' | 'PairsIntro' | 'MemoryTest' | 'SpeechIntro';
  skill: SkillKey; steps: string[];
  /** Recently shipped — shows a "New" chip until the user plays it once. */
  isNew?: boolean;
};

export const CATEGORIES: { key: CategoryKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'memory', label: 'Memory' },
  { key: 'speech', label: 'Speech' },
  { key: 'focus', label: 'Focus' },
  { key: 'language', label: 'Language' },
];

export const GAMES: Game[] = [
  { id: 'pattern', title: 'Pattern Recall', description: 'Watch tiles light up, then tap them back from memory.', category: 'memory', route: 'PatternIntro', skill: 'memory', steps: ['Watch the tiles light up', 'Tap the same tiles', 'Patterns get trickier'] },
  { id: 'colorclash', title: 'Color Clash', description: 'Name the ink colour, not the word, to train your focus.', category: 'focus', route: 'ColorClashIntro', skill: 'focus', steps: ['A colour word appears', 'Pick the colour of its ink', 'Go fast, stay accurate'] },
  { id: 'pairs', title: 'Card Match', description: 'Remember where each picture is, then flip cards to find the pairs.', category: 'memory', skill: 'memory', route: 'PairsIntro', isNew: true, steps: ['Study the cards', 'Flip two to find a pair', 'More cards each level'] },
  { id: 'echo', title: 'Echo Cards', description: 'Watch, remember and repeat the card sequence.', category: 'memory', skill: 'working', route: 'EchoIntro', steps: ['Cards flip in order', 'Remember the sequence', 'Repeat it back'] },
  { id: 'numberorder', title: 'Number Order', description: 'Put numbers in the correct order to sharpen your focus.', category: 'focus', skill: 'speed', route: 'NumberOrderIntro', steps: ['Numbers appear scattered', 'Tap them from lowest to highest', 'Beat your best time'] },
  { id: 'wordsearch', title: 'Word Search', description: 'Find the suggested words in the word search puzzle.', category: 'language', skill: 'language', route: 'WordSearchIntro', steps: ['See the word list', 'Swipe across letters', 'Find every word'] },
  { id: 'oddone', title: 'Odd One Out', description: "Spot the word that doesn't belong with the others.", category: 'language', skill: 'language', route: 'OddOneOutIntro', isNew: true, steps: ['Read all four words', "Tap the one that doesn't fit", 'Groups get trickier'] },
  { id: 'sentence', title: 'Sentence Builder', description: 'Put the jumbled words in the right order.', category: 'language', skill: 'language', route: 'SentenceIntro', isNew: true, steps: ['Look at the jumbled words', 'Tap them in sentence order', 'Sentences get longer'] },
  { id: 'memorytest', title: 'Memory Test', description: 'Memorise everyday objects, then pick them out.', category: 'memory', route: 'MemoryTest', skill: 'memory', steps: ['Study the objects', 'Pick the ones you saw', 'Get your score'] },
  { id: 'talk', title: 'Talk Test', description: 'Answer simple questions out loud to check your speech.', category: 'speech', route: 'SpeechIntro', skill: 'speech', steps: ['Read the question', 'Answer out loud', 'See your speech insights'] },
];
