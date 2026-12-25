import { Card } from '../lib/card';
import { canAdd, Deck, EGG_DECK_MAX, MAIN_DECK_SIZE, splitDeck, validateDeck } from '../lib/deck';
import DeckExport from './DeckExport';
import MemoryCurve from './MemoryCurve';

type Props = {
    deck: Deck;
    saveFailed: boolean;
    onAdd: (card: Card) => void;
    onRemove: (id: string) => void;
    onClear: () => void;
    onClose: () => void;
};

const STEP_BUTTON =
    'size-8 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-sky-600 disabled:cursor-not-allowed disabled:text-slate-300';

export default function DeckDrawer({ deck, saveFailed, onAdd, onRemove, onClear, onClose }: Props) {
    const { eggs, main } = splitDeck(deck);
    const { mainCount, eggCount, issues, valid } = validateDeck(deck);

    const sections = [
        { title: 'Digi-Eggs', count: `${eggCount}/${EGG_DECK_MAX}`, entries: eggs },
        { title: 'Main deck', count: `${mainCount}/${MAIN_DECK_SIZE}`, entries: main }
    ];

    return (
        <aside
            id="deck-drawer"
            aria-label="Decklist"
            onKeyDown={(e) => e.key === 'Escape' && onClose()}
            className="fixed inset-y-0 right-0 z-20 flex w-full flex-col border-l border-slate-200 bg-white shadow-xl sm:w-96"
        >
            <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                <h2 className="text-lg font-semibold text-slate-900">Decklist</h2>
                <div className="flex gap-2">
                    <button
                        type="button"
                        disabled={deck.length === 0}
                        onClick={() => window.confirm('Remove every card from this deck?') && onClear()}
                        className="rounded-md px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-300"
                    >
                        Clear
                    </button>
                    <button
                        type="button"
                        autoFocus
                        onClick={onClose}
                        className="rounded-md px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
                    >
                        Close
                    </button>
                </div>
            </header>

            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
                {saveFailed && (
                    <p role="alert" className="text-sm text-red-700">
                        This browser could not save your deck. It will be lost when you close the page.
                    </p>
                )}

                <ul aria-label="Deck check" className={`text-sm ${valid ? 'text-green-700' : 'text-amber-800'}`}>
                    {valid ? <li>✓ Deck is legal size</li> : issues.map((issue) => <li key={issue}>! {issue}</li>)}
                </ul>

                <MemoryCurve deck={deck} />

                {deck.length === 0 && (
                    <p className="text-sm text-slate-600">Search for a card, then add it to start your deck.</p>
                )}

                {sections.map(({ title, count, entries }) => entries.length > 0 && (
                    <section key={title} aria-label={title}>
                        <h3 className="flex justify-between text-sm font-semibold text-slate-900">
                            <span>{title}</span>
                            <span className="tabular-nums">{count}</span>
                        </h3>
                        <ul className="mt-1 divide-y divide-slate-100">
                            {entries.map(({ card, count: copies }) => (
                                <li key={card.id} className="flex items-center gap-2 py-1.5">
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm text-slate-900" title={card.name}>{card.name}</p>
                                        <p className="text-xs text-slate-600">{card.id}</p>
                                    </div>
                                    <button
                                        type="button"
                                        aria-label={`Remove one ${card.name} ${card.id}`}
                                        onClick={() => onRemove(card.id)}
                                        className={STEP_BUTTON}
                                    >
                                        −
                                    </button>
                                    <span className="w-5 text-center text-sm tabular-nums">{copies}</span>
                                    <button
                                        type="button"
                                        aria-label={`Add one ${card.name} ${card.id}`}
                                        disabled={!canAdd(deck, card)}
                                        onClick={() => onAdd(card)}
                                        className={STEP_BUTTON}
                                    >
                                        +
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>

            <footer className="border-t border-slate-200 px-4 py-3">
                <DeckExport deck={deck} />
            </footer>
        </aside>
    );
}
