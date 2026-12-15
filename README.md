# Calories: personal calorie tracker

A personal MyFitnessPal replacement. It's one static web page hosted on GitHub Pages and installed on an iPhone with Safari's "Add to Home Screen". It's used only for logging on the phone.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app (HTML + CSS + JS, no build step) |
| `pret-us.json` | Bundled Pret A Manger US menu (184 items) |
| `apple-touch-icon.png`, `icon-512.png` | Home-screen and browser icons |
| `serve.js` | Local test server: `node serve.js`, then open http://localhost:8765 |
| `tools/build-pret.js` | Rebuilds `pret-us.json` from a raw menu pull (see below) |

GitHub Pages serves the repo root. Pushing to `main` updates the live app in about a minute. On the iPhone, swipe the app closed and reopen it to pick up changes.

## How it works

- **Storage:** everything is in `localStorage` under the key `calTracker.v1`, on the phone only. There's no server and no sync. Settings has Export/Import backup.
- **Food sources** (searched in parallel):
  - **Pret A Manger:** `pret-us.json`, loaded on first search.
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
