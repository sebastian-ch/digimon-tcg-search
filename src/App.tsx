import { useState } from 'react';
import DeckDrawer from './components/DeckDrawer';
import SearchBar from './components/SearchBar';
import { useDeck } from './hooks/useDeck';
import { MAIN_DECK_SIZE, validateDeck } from './lib/deck';

function App() {
  const { deck, saveFailed, add, remove, clear } = useDeck();
  const [open, setOpen] = useState(false);

  return (
    <div className={`min-h-screen bg-slate-50 px-4 py-10 ${open ? 'sm:pr-100' : ''}`}>
      <SearchBar deck={deck} onAdd={add} />
      {open ? (
        <DeckDrawer
          deck={deck}
          saveFailed={saveFailed}
          onAdd={add}
          onRemove={remove}
          onClear={clear}
          onClose={() => setOpen(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed right-4 bottom-4 z-10 rounded-full bg-slate-900 px-5 py-3 font-medium text-white shadow-lg hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          Deck {validateDeck(deck).mainCount}/{MAIN_DECK_SIZE}
        </button>
      )}
    </div>
  );
}

export default App;
