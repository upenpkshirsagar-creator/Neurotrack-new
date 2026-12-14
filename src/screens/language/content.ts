import type { Lang } from '../../i18n';

type L<T> = Record<Lang, T>;

/** Three words share a group; the fourth (`odd`) does not. `why` names the group. */
export type OddSet = { words: L<string[]>; odd: L<string>; why: L<string> };

const o = (en: [string, string, string, string, string], hi: [string, string, string, string, string], mr: [string, string, string, string, string]): OddSet => ({
  words: { en: en.slice(0, 3), hi: hi.slice(0, 3), mr: mr.slice(0, 3) },
  odd: { en: en[3], hi: hi[3], mr: mr[3] },
  why: { en: en[4], hi: hi[4], mr: mr[4] },
});

export const ODD_EASY: OddSet[] = [
  o(['Apple', 'Mango', 'Banana', 'Chair', 'fruits'], ['सेब', 'आम', 'केला', 'कुर्सी', 'फल'], ['सफरचंद', 'आंबा', 'केळे', 'खुर्ची', 'फळे']),
  o(['Dog', 'Cat', 'Cow', 'Rose', 'animals'], ['कुत्ता', 'बिल्ली', 'गाय', 'गुलाब', 'जानवर'], ['कुत्रा', 'मांजर', 'गाय', 'गुलाब', 'प्राणी']),
  o(['Red', 'Blue', 'Green', 'Table', 'colours'], ['लाल', 'नीला', 'हरा', 'मेज़', 'रंग'], ['लाल', 'निळा', 'हिरवा', 'टेबल', 'रंग']),
  o(['Shirt', 'Saree', 'Trousers', 'Spoon', 'clothes'], ['कमीज़', 'साड़ी', 'पतलून', 'चम्मच', 'कपड़े'], ['शर्ट', 'साडी', 'पँट', 'चमचा', 'कपडे']),
  o(['Bus', 'Train', 'Car', 'Pillow', 'vehicles'], ['बस', 'रेलगाड़ी', 'कार', 'तकिया', 'वाहन'], ['बस', 'आगगाडी', 'मोटार', 'उशी', 'वाहने']),
  o(['Hand', 'Foot', 'Nose', 'Cloud', 'body parts'], ['हाथ', 'पैर', 'नाक', 'बादल', 'शरीर के अंग'], ['हात', 'पाय', 'नाक', 'ढग', 'शरीराचे अवयव']),
  o(['Monday', 'Friday', 'Sunday', 'January', 'days of the week'], ['सोमवार', 'शुक्रवार', 'रविवार', 'जनवरी', 'सप्ताह के दिन'], ['सोमवार', 'शुक्रवार', 'रविवार', 'जानेवारी', 'आठवड्याचे वार']),
];

export const ODD_MEDIUM: OddSet[] = [
  o(['Doctor', 'Teacher', 'Farmer', 'Hospital', 'jobs people do'], ['डॉक्टर', 'शिक्षक', 'किसान', 'अस्पताल', 'पेशे'], ['डॉक्टर', 'शिक्षक', 'शेतकरी', 'रुग्णालय', 'व्यवसाय']),
  o(['Potato', 'Onion', 'Carrot', 'Grapes', 'vegetables'], ['आलू', 'प्याज़', 'गाजर', 'अंगूर', 'सब्ज़ियाँ'], ['बटाटा', 'कांदा', 'गाजर', 'द्राक्षे', 'भाज्या']),
  o(['Sparrow', 'Crow', 'Parrot', 'Fish', 'birds'], ['गौरैया', 'कौआ', 'तोता', 'मछली', 'पक्षी'], ['चिमणी', 'कावळा', 'पोपट', 'मासा', 'पक्षी']),
  o(['Milk', 'Water', 'Juice', 'Bread', 'drinks'], ['दूध', 'पानी', 'जूस', 'रोटी', 'पेय'], ['दूध', 'पाणी', 'रस', 'पोळी', 'पेये']),
  o(['Happy', 'Sad', 'Angry', 'Tall', 'feelings'], ['खुश', 'उदास', 'नाराज़', 'लंबा', 'भावनाएँ'], ['आनंदी', 'दुःखी', 'रागावलेला', 'उंच', 'भावना']),
  o(['Guitar', 'Flute', 'Drum', 'Brush', 'musical instruments'], ['गिटार', 'बाँसुरी', 'ढोल', 'ब्रश', 'वाद्य यंत्र'], ['गिटार', 'बासरी', 'ढोल', 'ब्रश', 'वाद्ये']),
  o(['Summer', 'Winter', 'Monsoon', 'Morning', 'seasons'], ['गर्मी', 'सर्दी', 'बरसात', 'सुबह', 'मौसम'], ['उन्हाळा', 'हिवाळा', 'पावसाळा', 'सकाळ', 'ऋतू']),
];

export const ODD_HARD: OddSet[] = [
  o(['Run', 'Jump', 'Swim', 'Quickly', 'actions'], ['दौड़ना', 'कूदना', 'तैरना', 'जल्दी', 'क्रियाएँ'], ['धावणे', 'उडी मारणे', 'पोहणे', 'लवकर', 'क्रिया']),
  o(['Knife', 'Scissors', 'Axe', 'Rope', 'things that cut'], ['चाकू', 'कैंची', 'कुल्हाड़ी', 'रस्सी', 'काटने वाली चीज़ें'], ['सुरी', 'कात्री', 'कुऱ्हाड', 'दोरी', 'कापणाऱ्या वस्तू']),
  o(['Kilogram', 'Gram', 'Tonne', 'Metre', 'units of weight'], ['किलो', 'ग्राम', 'टन', 'मीटर', 'वज़न की इकाइयाँ'], ['किलो', 'ग्रॅम', 'टन', 'मीटर', 'वजनाची एकके']),
  o(['Sun', 'Moon', 'Star', 'Mountain', 'things in the sky'], ['सूरज', 'चाँद', 'तारा', 'पहाड़', 'आकाश की चीज़ें'], ['सूर्य', 'चंद्र', 'तारा', 'डोंगर', 'आकाशातील गोष्टी']),
  o(['Pen', 'Pencil', 'Chalk', 'Eraser', 'things you write with'], ['पेन', 'पेंसिल', 'चॉक', 'रबड़', 'लिखने की चीज़ें'], ['पेन', 'पेन्सिल', 'खडू', 'खोडरबर', 'लिहिण्याच्या वस्तू']),
  o(['Gold', 'Silver', 'Iron', 'Wood', 'metals'], ['सोना', 'चाँदी', 'लोहा', 'लकड़ी', 'धातुएँ'], ['सोने', 'चांदी', 'लोखंड', 'लाकूड', 'धातू']),
  o(['Two', 'Four', 'Eight', 'Seven', 'even numbers'], ['दो', 'चार', 'आठ', 'सात', 'सम संख्याएँ'], ['दोन', 'चार', 'आठ', 'सात', 'सम संख्या']),
  o(['Whisper', 'Shout', 'Sing', 'Listen', 'ways to use your voice'], ['फुसफुसाना', 'चिल्लाना', 'गाना', 'सुनना', 'आवाज़ के काम'], ['कुजबुजणे', 'ओरडणे', 'गाणे', 'ऐकणे', 'आवाजाचे प्रकार']),
];

/** A sentence as words in the right order; `alt` lists other orders that are also correct. */
export type Sentence = { words: string[]; alt?: string[][] };

const s = (text: string, ...alt: string[]): Sentence => ({ words: text.split(' '), alt: alt.map((a) => a.split(' ')) });

export const SENTENCES: L<Sentence[]> = {
  en: [
    s('I drink tea'),
    s('Birds can fly'),
    s('She reads books'),
    s('The baby is sleeping'),
    s('My dog loves walks'),
    s('Please close the door'),
    s('I go to the market'),
    s('She is reading a book'),
    s('Please switch off the fan'),
    s('Grandma tells us a story'),
    s('I wash my hands before eating', 'Before eating I wash my hands'),
    s('The children are singing a song'),
    s('My friend called me last night', 'Last night my friend called me'),
    s('My son plays cricket after school', 'After school my son plays cricket'),
    s('We water the plants every morning', 'Every morning we water the plants'),
    s('The train leaves the station at noon', 'At noon the train leaves the station'),
  ],
  hi: [
    s('बच्चा सो रहा है'),
    s('मुझे चाय पसंद है', 'चाय मुझे पसंद है'),
    s('कृपया दरवाज़ा बंद करें'),
    s('मैं बाज़ार जा रहा हूँ'),
    s('वह किताब पढ़ रही है'),
    s('पक्षी आसमान में उड़ते हैं', 'आसमान में पक्षी उड़ते हैं'),
    s('हम रोज़ सुबह टहलते हैं', 'रोज़ सुबह हम टहलते हैं'),
    s('दादी हमें कहानी सुनाती हैं'),
    s('कृपया पंखा बंद कर दीजिए'),
    s('खाने से पहले हाथ धोने चाहिए', 'हाथ खाने से पहले धोने चाहिए'),
    s('ट्रेन दोपहर में स्टेशन से निकलती है', 'दोपहर में ट्रेन स्टेशन से निकलती है', 'ट्रेन स्टेशन से दोपहर में निकलती है'),
    s('मेरा बेटा स्कूल के बाद क्रिकेट खेलता है', 'स्कूल के बाद मेरा बेटा क्रिकेट खेलता है'),
    s('हम हर सुबह पौधों को पानी देते हैं', 'हर सुबह हम पौधों को पानी देते हैं'),
  ],
  mr: [
    s('मी चहा पितो'),
    s('बाळ झोपले आहे'),
    s('पक्षी आकाशात उडतात', 'आकाशात पक्षी उडतात'),
    s('जेवणापूर्वी हात धुवा', 'हात जेवणापूर्वी धुवा'),
    s('कृपया दरवाजा बंद करा'),
    s('ती पुस्तक वाचत आहे'),
    s('मी बाजारात जात आहे'),
    s('आजी आम्हाला गोष्ट सांगते'),
    s('कृपया पंखा बंद करा'),
    s('गाडी दुपारी स्टेशनवरून सुटते', 'दुपारी गाडी स्टेशनवरून सुटते'),
    s('आम्ही रोज सकाळी फिरायला जातो', 'रोज सकाळी आम्ही फिरायला जातो'),
    s('माझा मुलगा शाळेनंतर क्रिकेट खेळतो', 'शाळेनंतर माझा मुलगा क्रिकेट खेळतो'),
    s('आम्ही दररोज सकाळी झाडांना पाणी घालतो', 'दररोज सकाळी आम्ही झाडांना पाणी घालतो'),
  ],
};

export const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

/** A puzzle round: four shuffled words and the index of the odd one. */
export type OddRound = { words: string[]; odd: number; why: string };

export function makeOddRounds(lang: Lang): OddRound[] {
  const pick = (pool: OddSet[], n: number) => shuffle(pool).slice(0, n);
  return [...pick(ODD_EASY, 4), ...pick(ODD_MEDIUM, 3), ...pick(ODD_HARD, 3)].map((set) => {
    const words = shuffle([...set.words[lang], set.odd[lang]]);
    return { words, odd: words.indexOf(set.odd[lang]), why: set.why[lang] };
  });
}

/** Eight sentences, shortest first, each with its words shuffled into a different order. */
export type SentenceRound = { answer: Sentence; tiles: string[] };

export function makeSentenceRounds(lang: Lang, n = 8): SentenceRound[] {
  return shuffle(SENTENCES[lang]).slice(0, n)
    .sort((a, b) => a.words.length - b.words.length)
    .map((answer) => {
      let tiles = shuffle(answer.words);
      for (let i = 0; i < 10 && isCorrect(answer, tiles); i++) tiles = shuffle(answer.words);
      return { answer, tiles };
    });
}

export function isCorrect(answer: Sentence, words: string[]) {
  const got = words.join(' ');
  return [answer.words, ...(answer.alt ?? [])].some((w) => w.join(' ') === got);
}
