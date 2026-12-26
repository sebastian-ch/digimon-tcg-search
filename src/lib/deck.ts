import { Card, isEgg } from './card';

export const MAIN_DECK_SIZE = 50;
export const EGG_DECK_MAX = 5;
export const STORAGE_KEY = 'digimon-tcg-search:deck';

export type DeckEntry = { card: Card; count: number };
export type Deck = DeckEntry[];

const TYPE_ORDER = ['Digi-Egg', 'Digimon', 'Dual', 'Tamer', 'Option'];

const typeRank = (card: Card) => {
    const rank = TYPE_ORDER.indexOf(card.type);
    return rank === -1 ? TYPE_ORDER.length : rank;
};

const compareEntries = (a: DeckEntry, b: DeckEntry) =>
    typeRank(a.card) - typeRank(b.card) ||
    (a.card.level ?? 0) - (b.card.level ?? 0) ||
    a.card.id.localeCompare(b.card.id, 'en', { numeric: true });

const total = (entries: Deck) => entries.reduce((sum, entry) => sum + entry.count, 0);

export const countOf = (deck: Deck, id: string) =>
    deck.find((entry) => entry.card.id === id)?.count ?? 0;

const copiesTowardsLimit = (deck: Deck, card: Card) =>
    total(deck.filter((entry) => entry.card.limitId === card.limitId));

export const canAdd = (deck: Deck, card: Card) => copiesTowardsLimit(deck, card) < card.copyLimit;

export const addCard = (deck: Deck, card: Card): Deck => {
    if (!canAdd(deck, card)) {
        return deck;
    }
    const others = deck.filter((entry) => entry.card.id !== card.id);
    return [...others, { card, count: countOf(deck, card.id) + 1 }].sort(compareEntries);
};

export const removeCard = (deck: Deck, id: string): Deck =>
    deck
        .map((entry) => (entry.card.id === id ? { ...entry, count: entry.count - 1 } : entry))
        .filter((entry) => entry.count > 0);

export const splitDeck = (deck: Deck) => ({
    eggs: deck.filter((entry) => isEgg(entry.card)),
    main: deck.filter((entry) => !isEgg(entry.card))
});

const cards = (count: number) => `${count} ${count === 1 ? 'card' : 'cards'}`;

export const validateDeck = (deck: Deck) => {
    const { eggs, main } = splitDeck(deck);
    const mainCount = total(main);
    const eggCount = total(eggs);
    const issues: string[] = [];

    if (mainCount < MAIN_DECK_SIZE) {
        issues.push(`Main deck is ${cards(MAIN_DECK_SIZE - mainCount)} short`);
    } else if (mainCount > MAIN_DECK_SIZE) {
        issues.push(`Main deck is ${cards(mainCount - MAIN_DECK_SIZE)} over`);
    }
    if (eggCount > EGG_DECK_MAX) {
        issues.push(`Digi-Egg deck is ${cards(eggCount - EGG_DECK_MAX)} over`);
    }

    return { mainCount, eggCount, issues, valid: issues.length === 0 };
};

const CURVE_TOP = 13;

/** Main deck cards per play cost: 0 to 12, then 13+, then "?" if any card has no listed cost. */
export const memoryCurve = (deck: Deck) => {
    const { main } = splitDeck(deck);
    const curve = Array.from({ length: CURVE_TOP + 1 }, (_, cost) => ({
        label: cost === CURVE_TOP ? `${cost}+` : `${cost}`,
        count: 0
    }));
    let unknown = 0;

    for (const { card, count } of main) {
        if (card.playCost === null) {
            unknown += count;
        } else {
            curve[Math.min(card.playCost, CURVE_TOP)].count += count;
        }
    }

    return unknown > 0 ? [...curve, { label: '?', count: unknown }] : curve;
};

/** The JSON array that Tabletop Simulator importers and digimoncard.dev call "TTS". */
export const toTtsExport = (deck: Deck) =>
    JSON.stringify([
        'Exported from https://sebastian-ch.github.io/digimon-tcg-search',
        ...deck.flatMap(({ card, count }) => Array<string>(count).fill(card.id))
    ]);

/** The "4 Agumon BT1-010" text list used by digimoncard.dev. */
export const toTextExport = (deck: Deck) =>
    ['// Digimon DeckList', '', ...deck.map(({ card, count }) => `${count} ${card.name} ${card.id}`)].join('\n');

const isEntry = (value: any): value is DeckEntry =>
    Number.isInteger(value?.count) &&
    value.count > 0 &&
    ['id', 'name', 'type', 'limitId'].every((key) => typeof value.card?.[key] === 'string') &&
    ['level', 'playCost'].every((key) => value.card[key] === null || Number.isInteger(value.card[key])) &&
    Number.isInteger(value.card.copyLimit);

/** Reads a saved deck, dropping anything unreadable. */
export const parseDeck = (saved: string | null): Deck => {
    try {
        const value: unknown = JSON.parse(saved ?? '[]');
        return Array.isArray(value) ? value.filter(isEntry).sort(compareEntries) : [];
    } catch {
        return [];
    }
};
