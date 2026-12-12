export const INK: Record<string, string> = { red: '#F04B4B', blue: '#3B82F6', green: '#22B55A', yellow: '#FBBF0F' };
export const INK_KEYS = ['red', 'blue', 'green', 'yellow'] as const;
export type InkKey = (typeof INK_KEYS)[number];
export const LABEL: Record<InkKey, string> = { red: 'Red', blue: 'Blue', green: 'Green', yellow: 'Yellow' };
export const ROUND_SECS = 30;
