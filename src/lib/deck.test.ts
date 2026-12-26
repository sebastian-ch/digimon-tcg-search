import { describe, expect, it } from 'vitest';
import { Card, toCard } from './card';
import {
    addCard, canAdd, countOf, Deck, memoryCurve, parseDeck, removeCard, toTextExport, toTtsExport, validateDeck
} from './deck';

const card = (id: string, overrides: Record<string, unknown> = {}): Card =>
    toCard({ id, name: `Card ${id}`, type: 'Digimon', level: 3, play_cost: 3, ...overrides })!;

const egg = (id: string) => card(id, { type: 'Digi-Egg', level: 2, play_cost: null });

const add = (deck: Deck, item: Card, times: number) =>
    Array.from({ length: times }).reduce<Deck>((current) => addCard(current, item), deck);

/** `count` cards in playsets of four. */
const mainDeck = (count: number) =>
    Array.from({ length: count }).reduce<Deck>(
        (deck, _, i) => addCard(deck, card(`BT1-${100 + Math.floor(i / 4)}`)), []
    );

describe('copy limits', () => {
    it('stops at four copies', () => {
        const deck = add([], card('BT1-010'), 6);
        expect(countOf(deck, 'BT1-010')).toBe(4);
        expect(canAdd(deck, card('BT1-010'))).toBe(false);
    });

    it('allows 50 copies when the card says so', () => {
        const eosmon = card('BT6-085', {
            main_effect: "(Rule) You can include up to 50 copies of cards with this card's card number in your deck."
        });
        expect(countOf(add([], eosmon, 60), 'BT6-085')).toBe(50);
    });

    it('shares the limit between a card and the number it is also treated as', () => {
        const reprint = card('RB1-004', {
            main_effect: '(Rule) Card Number: Also treated as [P-009]. A deck may not have more than 4 total copies of this and [P-009].'
        });
        const original = card('P-009');

        const deck = add(add([], reprint, 3), original, 3);
        expect(countOf(deck, 'RB1-004')).toBe(3);
        expect(countOf(deck, 'P-009')).toBe(1);
        expect(canAdd(deck, reprint)).toBe(false);
    });

    it('removes one copy at a time, then the card', () => {
        const deck = add([], card('BT1-010'), 2);
        expect(countOf(removeCard(deck, 'BT1-010'), 'BT1-010')).toBe(1);
        expect(removeCard(removeCard(deck, 'BT1-010'), 'BT1-010')).toEqual([]);
    });
});

describe('validateDeck', () => {
    it.each([
        [49, ['Main deck is 1 card short']],
        [50, []],
        [52, ['Main deck is 2 cards over']]
    ])('checks a main deck of %i', (count, issues) => {
        expect(validateDeck(mainDeck(count))).toMatchObject({ mainCount: count, issues, valid: !issues.length });
    });

    it('allows up to five Digi-Eggs, counted apart from the main deck', () => {
        const five = add(add(mainDeck(50), egg('BT1-001'), 4), egg('BT1-002'), 1);
        expect(validateDeck(five)).toEqual({ mainCount: 50, eggCount: 5, issues: [], valid: true });

        const six = addCard(five, egg('BT1-002'));
        expect(validateDeck(six).issues).toEqual(['Digi-Egg deck is 1 card over']);
    });
});

describe('memoryCurve', () => {
    const counts = (deck: Deck) =>
        Object.fromEntries(memoryCurve(deck).filter((bar) => bar.count).map((bar) => [bar.label, bar.count]));

    it('counts copies by play cost, groups 13 and up, and leaves out eggs', () => {
        let deck = add([], egg('BT1-001'), 4);
        deck = add(deck, card('BT1-010', { play_cost: 0 }), 2);
        deck = add(deck, card('BT1-011', { play_cost: 12 }), 1);
        deck = add(deck, card('BT1-012', { play_cost: 13 }), 3);
        deck = add(deck, card('BT1-013', { play_cost: 20 }), 1);
        expect(counts(deck)).toEqual({ 0: 2, 12: 1, '13+': 4 });
    });

    it('shows cards with no listed cost separately instead of as zero', () => {
        expect(counts(add([], card('BT20-056', { play_cost: null }), 2))).toEqual({ '?': 2 });
        expect(memoryCurve([]).map((bar) => bar.label)).not.toContain('?');
    });
});

describe('exports', () => {
    const deck = [
        card('BT1-090', { type: 'Option', level: null }),
        card('BT10-010', { name: 'Agumon' }),
        card('BT2-010', { name: 'Agumon' }),
        card('BT2-010', { name: 'Agumon' }),
        egg('BT1-001')
    ].reduce(addCard, [] as Deck);

    it('writes a TTS array with one entry per copy, eggs first', () => {
        const [header, ...ids] = JSON.parse(toTtsExport(deck));
        expect(header).toMatch(/^Exported from https:/);
        expect(ids).toEqual(['BT1-001', 'BT2-010', 'BT2-010', 'BT10-010', 'BT1-090']);
    });

    it('writes a text list with quantity, name and id', () => {
        expect(toTextExport(deck)).toBe(
            '// Digimon DeckList\n\n1 Card BT1-001 BT1-001\n2 Agumon BT2-010\n1 Agumon BT10-010\n1 Card BT1-090 BT1-090'
        );
    });
});

describe('parseDeck', () => {
    it('round-trips a deck', () => {
        const deck = mainDeck(10);
        expect(parseDeck(JSON.stringify(deck))).toEqual(deck);
    });

    it('drops unreadable data', () => {
        const [good] = mainDeck(1);
        expect(parseDeck(null)).toEqual([]);
        expect(parseDeck('{oops')).toEqual([]);
        expect(parseDeck('{"a":1}')).toEqual([]);
        expect(parseDeck(JSON.stringify([null, { count: 2 }, { ...good, count: -1 }, good]))).toEqual([good]);
    });
});
