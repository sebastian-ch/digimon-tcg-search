import { useCallback, useEffect, useState } from 'react';
import { Card } from '../lib/card';
import { addCard, Deck, parseDeck, removeCard, STORAGE_KEY } from '../lib/deck';

const load = (): Deck => {
    try {
        return parseDeck(localStorage.getItem(STORAGE_KEY));
    } catch {
        return [];
    }
};

/** A deck kept in localStorage and in step with other open tabs. */
export function useDeck() {
    const [deck, setDeck] = useState<Deck>(load);
    const [saveFailed, setSaveFailed] = useState(false);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(deck));
            setSaveFailed(false);
        } catch {
            setSaveFailed(true);
        }
    }, [deck]);

    useEffect(() => {
        const onStorage = (event: StorageEvent) => {
            // key is null when another tab clears all storage
            if (event.key === STORAGE_KEY || event.key === null) {
                setDeck(parseDeck(event.newValue));
            }
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    return {
        deck,
        saveFailed,
        add: useCallback((card: Card) => setDeck((current) => addCard(current, card)), []),
        remove: useCallback((id: string) => setDeck((current) => removeCard(current, id)), []),
        clear: useCallback(() => setDeck([]), [])
    };
}
