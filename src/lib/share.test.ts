import { describe, expect, it } from 'vitest';
import { personalityShareText, scoreShareText, whatsappLink } from './share';

describe('share text', () => {
  it('matches the brief', () => {
    expect(personalityShareText('The Hostel Chef', 'https://x.app/')).toBe(
      'I\'m "The Hostel Chef" 🐢🍽️ — help Tortu fill its plate (30 sec): https://x.app/',
    );
    expect(scoreShareText(12, 'https://x.app/')).toBe('I caught 12 snacks for Tortu 🐢 — your turn: https://x.app/');
  });
  it('encodes the WhatsApp link', () => {
    expect(whatsappLink('a b')).toBe('https://wa.me/?text=a%20b');
  });
});
