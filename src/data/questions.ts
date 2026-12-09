// Single source of truth for question wording and answer labels.
// Final copy: do not reword, reorder, add or remove. Price ranges use an en dash (U+2013).

export type Sticker =
  | 'teacup' | 'lollipop' | 'bbq' | 'chef' | 'cupcakes' | 'ramen'
  | 'pizza' | 'donut' | 'waffles' | 'popcorn' | 'burger' | 'cake';

export interface Option {
  label: string;
  sticker?: Sticker;
}

export interface Question {
  id: 'q1' | 'q2' | 'q3' | 'q4';
  text: string;
  multi: boolean;
  mascot: Sticker;
  options: readonly Option[];
}

export const OTHERS_LABEL = 'Others';
export const OTHERS_MAX_LEN = 140;

export const QUESTIONS: readonly Question[] = [
  {
    id: 'q1',
    text: 'Where do you usually have your daily meals?',
    multi: true,
    mascot: 'teacup',
    options: [
      { label: 'Home-cooked meals', sticker: 'waffles' },
      { label: 'Cooking by myself', sticker: 'chef' },
      { label: 'Home cooks / homemade meal services', sticker: 'cupcakes' },
      { label: 'mess services', sticker: 'ramen' },
      { label: 'food delivery apps (Swiggy, Zomato)', sticker: 'pizza' },
      { label: 'Eating outside', sticker: 'bbq' },
    ],
  },
  {
    id: 'q2',
    text: 'How much do you currently spend per meal?',
    multi: false,
    mascot: 'popcorn',
    options: [
      { label: '₹100–₹200' },
      { label: '₹200–₹300' },
      { label: '₹300–₹400' },
      { label: '₹400+' },
    ],
  },
  {
    id: 'q3',
    text: 'What problems do you commonly face with your current food arrangements',
    multi: true,
    mascot: 'burger',
    options: [
      { label: 'Poor quantity' },
      { label: 'Too much oil' },
      { label: 'Late delivery' },
      { label: 'Taste' },
      { label: 'Stale' },
      { label: OTHERS_LABEL },
    ],
  },
  {
    id: 'q4',
    text: 'How much would you be willing to pay for a home-style meal?',
    multi: false,
    mascot: 'lollipop',
    options: [
      { label: '₹150–₹200' },
      { label: '₹200–₹250' },
      { label: '₹250–₹300' },
      { label: '₹300+' },
    ],
  },
] as const;

export const STICKERS: readonly Sticker[] = [
  'teacup', 'lollipop', 'bbq', 'chef', 'cupcakes', 'ramen',
  'pizza', 'donut', 'waffles', 'popcorn', 'burger', 'cake',
];

export function getQuestion(id: Question['id']): Question {
  return QUESTIONS.find((q) => q.id === id)!;
}

/** Join multi-select answers with ", " in the order the options are listed (not click order). */
export function joinAnswers(id: Question['id'], selected: readonly string[]): string {
  const q = getQuestion(id);
  return q.options
    .map((o) => o.label)
    .filter((l) => selected.includes(l))
    .join(', ');
}

export interface Personality {
  title: string;
  sticker: Sticker;
  line: string;
}

/** First matching rule wins. Takes the selected Q1 labels. */
export function pickPersonality(q1: readonly string[]): Personality {
  const has = (l: string) => q1.includes(l);
  if (has('Cooking by myself'))
    return { title: 'The Hostel Chef', sticker: 'chef', line: 'Your pan is always ready for a midnight masterpiece.' };
  if (has('food delivery apps (Swiggy, Zomato)'))
    return { title: 'The Delivery Pro', sticker: 'pizza', line: 'You know every shortcut to a hot meal at your door.' };
  if (has('mess services'))
    return { title: 'The Mess Veteran', sticker: 'ramen', line: 'You have seen every menu twice and survived with a smile.' };
  if (has('Home cooks / homemade meal services'))
    return { title: 'The Ghar-Ka-Khana Fan', sticker: 'cupcakes', line: 'You know a home-style plate when you taste one.' };
  if (has('Eating outside'))
    return { title: 'The Food Explorer', sticker: 'bbq', line: 'Every street corner is a new tasting adventure.' };
  return { title: 'The Home-Food Loyalist', sticker: 'waffles', line: 'Nothing beats the plate you grew up with.' };
}
