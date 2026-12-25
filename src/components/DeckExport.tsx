import { useEffect, useState } from 'react';
import { Deck, toTextExport, toTtsExport } from '../lib/deck';

const FORMATS = [
    { name: 'Tabletop Simulator', build: toTtsExport },
    { name: 'DigimonCard.dev', build: toTextExport }
];

export default function DeckExport({ deck }: { deck: Deck }) {
    const [copied, setCopied] = useState('');
    const [manualText, setManualText] = useState('');

    // An earlier export no longer matches once the deck changes
    useEffect(() => {
        setCopied('');
        setManualText('');
    }, [deck]);

    const copy = async ({ name, build }: (typeof FORMATS)[number]) => {
        const text = build(deck);
        try {
            await navigator.clipboard.writeText(text);
            setCopied(name);
            setManualText('');
        } catch {
            setCopied('');
            setManualText(text);
        }
    };

    return (
        <section aria-labelledby="deck-export">
            <h3 id="deck-export" className="text-sm font-semibold text-slate-900">Copy deck for</h3>
            <div className="mt-2 flex gap-2">
                {FORMATS.map((format) => (
                    <button
                        key={format.name}
                        type="button"
                        disabled={deck.length === 0}
                        onClick={() => copy(format)}
                        className="flex-1 rounded-md bg-sky-700 px-2 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                    >
                        {format.name}
                    </button>
                ))}
            </div>
            <p role="status" className="mt-1 text-xs text-slate-600">
                {copied && `Copied for ${copied}`}
                {manualText && 'Your browser blocked copying. Copy the text below instead.'}
            </p>
            {manualText && (
                <textarea
                    readOnly
                    aria-label="Deck export"
                    value={manualText}
                    onFocus={(e) => e.currentTarget.select()}
                    className="mt-1 h-24 w-full rounded-md border border-slate-300 p-2 font-mono text-xs"
                />
            )}
        </section>
    );
}
