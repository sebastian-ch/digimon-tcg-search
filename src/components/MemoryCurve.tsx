import { Deck, memoryCurve } from '../lib/deck';

const PLOT_HEIGHT = 80;

export default function MemoryCurve({ deck }: { deck: Deck }) {
    const curve = memoryCurve(deck);
    const highest = Math.max(1, ...curve.map((bar) => bar.count));

    return (
        <section aria-labelledby="memory-curve">
            <h3 id="memory-curve" className="text-sm font-semibold text-slate-900">Memory curve</h3>
            <p className="text-xs text-slate-600">Main deck cards by play cost</p>

            <div aria-hidden="true" className="mt-2 flex gap-0.5">
                {curve.map(({ label, count }) => (
                    <div
                        key={label}
                        title={`${label === '?' ? 'No play cost listed' : `Cost ${label}`}: ${count}`}
                        className="flex-1 text-center text-xs tabular-nums"
                    >
                        <div
                            className="flex flex-col items-center justify-end border-b border-slate-300"
                            style={{ height: PLOT_HEIGHT + 18 }}
                        >
                            {count > 0 && (
                                <>
                                    <span className="text-slate-700">{count}</span>
                                    <div
                                        className="w-full max-w-6 rounded-t bg-sky-600"
                                        style={{ height: (count / highest) * PLOT_HEIGHT }}
                                    />
                                </>
                            )}
                        </div>
                        <span className="text-slate-600">{label}</span>
                    </div>
                ))}
            </div>

            <div className="sr-only">
                <table>
                    <caption>Main deck cards by play cost</caption>
                    <thead>
                        <tr><th scope="col">Play cost</th><th scope="col">Cards</th></tr>
                    </thead>
                    <tbody>
                        {curve.map(({ label, count }) => (
                            <tr key={label}>
                                <th scope="row">{label === '?' ? 'Not listed' : label}</th>
                                <td>{count}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
