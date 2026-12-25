import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { STORAGE_KEY } from './lib/deck';

const AGUMON = { id: 'BT1-010', name: 'Agumon', type: 'Digimon', level: 3, play_cost: 3 };

const start = async () => {
    const user = userEvent.setup();
    const view = render(<App />);
    await user.type(screen.getByLabelText(/card name/i), 'agumon');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    const add = await screen.findByRole('button', { name: /add agumon bt1-010 to deck/i });
    return { user, view, add };
};

beforeEach(() => {
    localStorage.clear();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true, status: 200, statusText: 'OK', text: async () => JSON.stringify([AGUMON])
    } as Response);
});

afterEach(() => vi.restoreAllMocks());

describe('deck building', () => {
    it('adds search results up to the limit and keeps the deck after a reload', async () => {
        const { user, view, add } = await start();
        for (let i = 0; i < 4; i++) await user.click(add);
        expect(add).toBeDisabled();

        view.unmount();
        render(<App />);
        await user.click(screen.getByRole('button', { name: 'Deck 4/50' }));

        const drawer = screen.getByRole('complementary', { name: 'Decklist' });
        expect(within(drawer).getByText('Agumon')).toBeInTheDocument();
        expect(within(drawer).getByText(/46 cards short/i)).toBeInTheDocument();
        expect(within(drawer).getByRole('row', { name: '3 4' })).toBeInTheDocument();
    });

    it('changes quantities and clears from the drawer', async () => {
        const { user, add } = await start();
        await user.click(add);
        await user.click(screen.getByRole('button', { name: 'Deck 1/50' }));

        await user.click(screen.getByRole('button', { name: /add one agumon/i }));
        expect(screen.getByText('2/50')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /remove one agumon/i }));
        expect(screen.getByText('1/50')).toBeInTheDocument();

        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
        await user.click(screen.getByRole('button', { name: 'Clear' }));
        expect(screen.getByText('1/50')).toBeInTheDocument();
        confirm.mockReturnValue(true);
        await user.click(screen.getByRole('button', { name: 'Clear' }));
        expect(screen.queryByText('1/50')).not.toBeInTheDocument();
        expect(localStorage.getItem(STORAGE_KEY)).toBe('[]');
    });

    it('copies each export format in one click', async () => {
        const { user, add } = await start();
        await user.click(add);
        await user.click(screen.getByRole('button', { name: 'Deck 1/50' }));

        await user.click(screen.getByRole('button', { name: 'Tabletop Simulator' }));
        expect(await screen.findByText('Copied for Tabletop Simulator')).toBeInTheDocument();
        expect(JSON.parse(await navigator.clipboard.readText()).slice(1)).toEqual(['BT1-010']);

        await user.click(screen.getByRole('button', { name: 'DigimonCard.dev' }));
        expect(await screen.findByText('Copied for DigimonCard.dev')).toBeInTheDocument();
        expect(await navigator.clipboard.readText()).toContain('1 Agumon BT1-010');
    });

    it('shows the text when the browser blocks copying', async () => {
        const { user, add } = await start();
        await user.click(add);
        await user.click(screen.getByRole('button', { name: 'Deck 1/50' }));
        vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));

        await user.click(screen.getByRole('button', { name: 'DigimonCard.dev' }));
        expect(await screen.findByLabelText('Deck export')).toHaveValue('// Digimon DeckList\n\n1 Agumon BT1-010');
    });

    it('follows changes made in another tab', async () => {
        const { add, user } = await start();
        await user.click(add);
        act(() => { window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: '[]' })); });
        expect(screen.getByRole('button', { name: 'Deck 0/50' })).toBeInTheDocument();
    });

    it('warns when the deck cannot be saved', async () => {
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
        const { user } = await start();
        await user.click(screen.getByRole('button', { name: 'Deck 0/50' }));
        expect(screen.getByRole('alert')).toHaveTextContent(/could not save/i);
    });
});
