# Calories: personal calorie tracker

A personal MyFitnessPal replacement. It's one static web page hosted on GitHub Pages and installed on an iPhone with Safari's "Add to Home Screen". It's used only for logging on the phone.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app (HTML + CSS + JS, no build step) |
| `pret-us.json` | Bundled Pret A Manger US menu (184 items) |
| `chains/*.json` | Bundled Subway (188), Chipotle (171), Dig (53) and Domino's (714) menus |
| `apple-touch-icon.png`, `icon-512.png` | Home-screen and browser icons |
| `serve.js` | Local test server: `node serve.js`, then open http://localhost:8765 |
| `tools/build-pret.js` | Rebuilds `pret-us.json` from a raw menu pull (see below) |
| `tools/build-chain.js` | Builds `chains/<chain>.json` from a raw menu pull (see below) |

GitHub Pages serves the repo root. Pushing to `main` updates the live app in about a minute. On the iPhone, swipe the app closed and reopen it to pick up changes.

## How it works

- **Storage:** everything is in `localStorage` under the key `calTracker.v1`, on the phone only. There's no server and no sync. Settings has Export/Import backup.
- **Food sources** (searched in parallel):
  - **Restaurant chains:** Pret (`pret-us.json`), Subway, Chipotle, Dig and Domino's (`chains/*.json`), all listed in `CHAINS` in `index.html` and loaded on first search. Naming a chain narrows the search to it ("subway turkey"); the name alone lists its menu; a plain search ("chicken") shows up to 10 matches from each chain.
  - **USDA FoodData Central:** generic foods. Uses `DEMO_KEY` unless a personal key is saved in Settings.
  - **Open Food Facts:** branded foods and barcode lookups.
  - **My foods:** custom foods the user created or starred.
- **Barcode scanner:** uses the browser's `BarcodeDetector` where available. On iPhone it falls back to ZXing, loaded from jsDelivr. The camera needs HTTPS.
- **Units:** every food stores nutrients for one serving (`n`), plus `servingLabel` and optionally `servingG`, `gPerMl` and `measures`. Cups/tbsp/tsp/fl oz come from the label's volume ("2 tbsp (32 g)"), or from USDA portion data fetched in the background (`enrichUSDA`). Without either, they fall back to water density and are labeled "(est.)".
- **Amount picker:** a dropdown of fractions (⅛ … 3) plus "Other amount…", a free-text box that accepts `2`, `1.5`, `1 1/2`.

## Gotchas

- **USDA search URL:** the `dataType` parameter must keep the parentheses in `Survey (FNDDS)` unencoded. `%28` and `%29` get a 400 from USDA's server.
- **`DEMO_KEY` limit:** about 30 requests an hour per IP. Testing burns through it fast.
- **Pret data errors:** two items had clearly wrong fat values on pret.com. `build-pret.js` re-derives fat when the macros are more than 40% off the stated calories, and adds a note that the app shows.

## Refreshing the Pret menu

1. Open any pret.com/en-US product page in a browser.
2. Run a script in its console. It reads `/en-US/products` to get the categories, then fetches each `/en-US/products/categories/<slug>` page. From each page's `__NEXT_DATA__` it collects products with `nutritionals`, taking the `perServing` values for Calories, Protein, Carbohydrate and Total Fat.
3. Save the result as an array of rows, `[name, sku, category, kcal, protein, carbs, fat, averageWeight]`.
4. Run `node tools/build-pret.js raw.json pret-us.json`.
5. Update the "pulled" date in the Settings footer in `index.html`.

## Chain menus

Each comes from the chain's own US nutrition info:

| Chain | Source | Notes |
|---|---|---|
| Subway | US nutrition PDF, October 2026 (linked from subway.com/en-us/menunutrition/nutrition) | Subway lists only 6-inch values, so footlongs are 6-inch × 2, per the PDF's own instruction. |
| Chipotle | Nutrition facts PDF (dated Oct 2024, still the one the nutrition calculator links) plus the calculator's data for newer items (Smoked Brisket, Chili Lime Chips, bottled drinks) | Ingredient-level: log a bowl as its parts. Two Maine Root sodas have carbs that don't match their calories in Chipotle's data; they carry a note. |
| Dig (formerly Dig Inn) | Fall 2026 nutrition PDF, updated Nov 26, 2026 (linked from diginn.com/nutrition) | Values printed as "<1 g" are stored as 0. dig.com is not Dig's site. |
| Domino's | Nutrition Guide, October 2026 (linked from dominos.com/content/nutrition) | Specialty pizzas are Hand Tossed only. Domino's gives no cheese pizza total, so "Cheese Pizza" rows add up crust + sauce + regular cheese and carry a note; other pizzas are logged as cheese pizza plus per-slice topping rows. |

To refresh one: pull the chain's nutrition data into a raw file shaped like `{ source, asOf, items: [[name, id, category, kcal, protein, carbs, fat, servingLabel, note?], ...] }`, run `node tools/build-chain.js raw.json chains/<chain>.json`, and check any rows it flags. Unlike `build-pret.js`, it never changes a number. Keep each row's `id` stable, since logged entries reference it.
