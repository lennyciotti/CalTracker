// Turns a raw chain menu pull into chains/<chain>.json and reports suspicious rows.
// usage: node tools/build-chain.js <raw.json> <out.json>
// raw: { source, asOf, items: [[name, id, category, kcal, protein_g, carbs_g, fat_g, servingLabel, note?], ...] }
// Unlike build-pret.js this never changes a number: rows whose macros are far off the stated calories
// are kept as published, given a note the app shows, and listed so they can be checked by hand.
const fs = require('fs');
const [raw, out] = process.argv.slice(2);
const src = JSON.parse(fs.readFileSync(raw, 'utf8'));
const items = [], flagged = [], seen = new Set();
for (const [name, id, cat, kcal, p, c, f, serving, rawNote] of src.items) {
  if (typeof kcal !== 'number') { flagged.push(`${name}: no calories, skipped`); continue; }
  if (seen.has(id)) { flagged.push(`${name}: duplicate id ${id}, skipped`); continue; }
  seen.add(id);
  let note = rawNote;
  if ([p, c, f].every(x => typeof x === 'number')) {
    const macroKcal = p * 4 + c * 4 + f * 9;
    if (kcal >= 100 && Math.abs(macroKcal - kcal) / kcal > 0.4) {
      flagged.push(`${name}: kcal ${kcal}, P${p} C${c} F${f} -> macros = ${Math.round(macroKcal)} kcal`);
      note = 'macros don\'t add up to the calories in the published data';
    }
  } else note = 'protein/carbs/fat not published';
  const row = [name, id, cat, kcal, p ?? null, c ?? null, f ?? null, serving || '1 item'];
  items.push(note ? [...row, note] : row);
}
fs.mkdirSync(require('path').dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ source: src.source, fetched: src.asOf || null,
  fields: ['name', 'id', 'category', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'servingLabel', 'note?'], items }));
console.log(items.length + ' items written');
console.log(flagged.join('\n') || 'no flagged rows');
