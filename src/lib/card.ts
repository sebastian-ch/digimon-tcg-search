const IMAGE_BASE = 'https://images.digimoncard.io/images/cards';

export const DEFAULT_COPY_LIMIT = 4;

export type Card = {
    id: string;
    name: string;
    type: string;
    level: number | null;
    /** null when the API lists no play cost (Digi-Eggs, and a few other cards). */
    playCost: number | null;
    copyLimit: number;
    /** Cards with the same limitId share one copy limit. Usually the card's own id. */
    limitId: string;
};

const numberOrNull = (value: unknown) =>
    typeof value === 'number' && Number.isFinite(value) ? value : null;

/** Reads a card from the digimoncard.io API. */
export const toCard = (value: any): Card | null => {
    if (!value || typeof value.id !== 'string') {
        return null;
    }

    const text = [value.main_effect, value.source_effect, value.alt_effect].join(' ');
    // e.g. Eosmon: "You can include up to 50 copies of cards with this card's card number"
    const copies = text.match(/include up to (\d+) copies/i);
    // e.g. RB1-004: "Also treated as [P-009]. A deck may not have more than 4 total copies..."
    const alias = text.match(/also treated as \[([A-Z0-9]+-\d+)\]\. A deck may not have more/i);

    return {
        id: value.id,
        name: typeof value.name === 'string' ? value.name : value.id,
        type: typeof value.type === 'string' ? value.type : 'Unknown',
        level: numberOrNull(value.level),
        playCost: numberOrNull(value.play_cost),
        copyLimit: copies ? Number(copies[1]) : DEFAULT_COPY_LIMIT,
        limitId: alias ? alias[1] : value.id
    };
};

export const isEgg = (card: Card) => card.type === 'Digi-Egg';

export const cardImage = (card: Card) => `${IMAGE_BASE}/${card.id}.jpg`;
