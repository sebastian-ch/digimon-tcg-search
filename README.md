# digimon-tcg-search

Search Digimon Trading Card Game cards and build a deck from the results.

## Decklist

- The deck is saved in your browser (`localStorage`). There is no account or server.
- A legal deck has exactly 50 main deck cards and 0 to 5 Digi-Eggs. Copies stop at 4 per card number, apart from cards whose text sets a different rule. The banned and restricted list is not checked.
- The memory curve counts main deck cards by play cost. `?` means the card data lists no play cost.
- **Tabletop Simulator** copies the JSON card list that digimoncard.dev calls "TTS". **DigimonCard.dev** copies a text list to paste into its deck import.

## Development

```sh
npm install
npm run dev
npm test
npm run build
```
