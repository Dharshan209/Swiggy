import { describe, expect, it } from 'vitest';
import { QUESTIONS, joinAnswers, pickPersonality } from './questions';

const EN = '–';
const labels = (id: string) => QUESTIONS.find((q) => q.id === id)!.options.map((o) => o.label);

describe('exact labels', () => {
  it('Q1', () => {
    expect(QUESTIONS[0].text).toBe('Where do you usually have your daily meals?');
    expect(labels('q1')).toEqual([
      'Home-cooked meals',
      'Cooking by myself',
      'Home cooks / homemade meal services',
      'mess services',
      'food delivery apps (Swiggy, Zomato)',
      'Eating outside',
    ]);
  });
  it('Q2 uses en dash', () => {
    expect(QUESTIONS[1].text).toBe('How much do you currently spend per meal?');
    expect(labels('q2')).toEqual([`₹100${EN}₹200`, `₹200${EN}₹300`, `₹300${EN}₹400`, '₹400+']);
  });
  it('Q3', () => {
    expect(QUESTIONS[2].text).toBe('What problems do you commonly face with your current food arrangements');
    expect(labels('q3')).toEqual(['Poor quantity', 'Too much oil', 'Late delivery', 'Taste', 'Stale', 'Others']);
  });
  it('Q4 uses en dash', () => {
    expect(QUESTIONS[3].text).toBe('How much would you be willing to pay for a home-style meal?');
    expect(labels('q4')).toEqual([`₹150${EN}₹200`, `₹200${EN}₹250`, `₹250${EN}₹300`, '₹300+']);
  });
  it('no hyphen-minus in price labels', () => {
    for (const l of [...labels('q2'), ...labels('q4')]) expect(l).not.toContain('-');
    expect(labels('q2')[0].charCodeAt(4)).toBe(0x2013);
  });
});

describe('joinAnswers', () => {
  it('joins with ", " in listed order, not click order', () => {
    expect(joinAnswers('q1', ['food delivery apps (Swiggy, Zomato)', 'mess services'])).toBe(
      'mess services, food delivery apps (Swiggy, Zomato)',
    );
  });
  it('single selection has no separator', () => {
    expect(joinAnswers('q3', ['Taste'])).toBe('Taste');
  });
  it('ignores unknown labels', () => {
    expect(joinAnswers('q3', ['Stale', 'bogus', 'Poor quantity'])).toBe('Poor quantity, Stale');
  });
});

describe('personality', () => {
  it('rule priority', () => {
    expect(pickPersonality(['Cooking by myself', 'mess services', 'Eating outside']).title).toBe('The Hostel Chef');
    expect(pickPersonality(['food delivery apps (Swiggy, Zomato)', 'mess services']).title).toBe('The Delivery Pro');
    expect(pickPersonality(['mess services', 'Home cooks / homemade meal services']).title).toBe('The Mess Veteran');
    expect(pickPersonality(['Home cooks / homemade meal services', 'Eating outside']).title).toBe('The Ghar-Ka-Khana Fan');
    expect(pickPersonality(['Eating outside', 'Home-cooked meals']).title).toBe('The Food Explorer');
    expect(pickPersonality(['Home-cooked meals']).title).toBe('The Home-Food Loyalist');
  });
  it('stickers', () => {
    expect(pickPersonality(['Cooking by myself']).sticker).toBe('chef');
    expect(pickPersonality(['food delivery apps (Swiggy, Zomato)']).sticker).toBe('pizza');
    expect(pickPersonality(['mess services']).sticker).toBe('ramen');
    expect(pickPersonality(['Home cooks / homemade meal services']).sticker).toBe('cupcakes');
    expect(pickPersonality(['Eating outside']).sticker).toBe('bbq');
    expect(pickPersonality([]).sticker).toBe('waffles');
  });
});
