import React, { useState } from 'react';
import { Card, cardImage, toCard } from '../lib/card';
import { canAdd, countOf, Deck } from '../lib/deck';

const API_URL = 'https://digimoncard.io/api-public/search';
const REQUEST_TIMEOUT = 10000;

type Props = {
    deck: Deck;
    onAdd: (card: Card) => void;
};

export default function SearchBar({ deck, onAdd }: Props) {

    const [searchInput, setSearchInput] = useState<string>('');
    const [results, setResults] = useState<Card[]>([]);
    const [error, setError] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);

    const fetchData = async (input: string) => {
        setLoading(true);
        setError('');

        const params = new URLSearchParams({ series: 'Digimon Card Game', n: input });
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

        try {
            const response = await fetch(`${API_URL}?${params}`, { signal: controller.signal });

            if (!response.ok) {
                throw new Error(`API returned ${response.status} ${response.statusText}`);
            }

            const body = await response.text();

            let payload: unknown;
            try {
                payload = JSON.parse(body);
            } catch {
                throw new Error(`API did not return JSON: ${body.slice(0, 120)}`);
            }

            if (!Array.isArray(payload)) {
                const message = (payload as any)?.error ?? JSON.stringify(payload).slice(0, 120);
                setResults([]);
                setError(`No results: ${message}`);
                return;
            }

            const cards = payload
                .map(toCard)
                .filter((card): card is Card => card !== null);

            setResults(cards);

            if (cards.length === 0) {
                setError(`No cards found for "${input}"`);
            }
        } catch (e) {
            setResults([]);
            if (e instanceof Error && e.name === 'AbortError') {
                setError('Request timed out. Please try again.');
            } else {
                setError(e instanceof Error ? e.message : 'Request failed');
            }
        } finally {
            clearTimeout(timer);
            setLoading(false);
        }
    };

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        if (searchInput) {
            fetchData(searchInput);
        }
    };

    return (
        <div className="mx-auto max-w-6xl">
            <form onSubmit={handleSubmit} className="flex flex-wrap items-end justify-center gap-3">
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="card-name" className="text-sm font-medium text-slate-700">
                        Card name
                    </label>
                    <input
                        id="card-name"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Agumon"
                        className="w-64 rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/30"
                    />
                </div>
                <button
                    type="submit"
                    disabled={!searchInput || loading}
                    className="rounded-md bg-sky-600 px-5 py-2 font-medium text-white transition-colors hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                    {loading ? 'Searching...' : 'Search'}
                </button>
            </form>

            {error && (
                <p role="alert" className="mt-6 text-center text-red-600">
                    {error}
                </p>
            )}

            <div className="mt-10 flex flex-wrap items-start justify-center gap-2">
                {results.map((card) => (
                    <div key={card.id} className="w-40">
                        <img
                            alt={card.name}
                            src={cardImage(card)}
                            loading="lazy"
                            className="w-full rounded-lg shadow-sm transition-transform hover:scale-105"
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        />
                        <p className="mt-1.5 truncate text-sm text-slate-900" title={card.name}>{card.name}</p>
                        <p className="text-xs text-slate-600">{card.id}</p>
                        <button
                            type="button"
                            aria-label={`Add ${card.name} ${card.id} to deck, ${countOf(deck, card.id)} in deck`}
                            disabled={!canAdd(deck, card)}
                            onClick={() => onAdd(card)}
                            className="mt-1.5 w-full rounded-md border border-slate-300 bg-white py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-sky-600 disabled:cursor-not-allowed disabled:text-slate-500 disabled:hover:bg-white"
                        >
                            {canAdd(deck, card) ? 'Add' : 'Max'}
                            {countOf(deck, card.id) > 0 && ` (${countOf(deck, card.id)})`}
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}
