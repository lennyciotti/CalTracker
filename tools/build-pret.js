// Turns the raw Pret pull into calorie-tracker/pret-us.json and reports suspicious macro rows.
// usage: node build-pret.js <raw.json> <out.json>
const fs = require('fs');
const [raw, out] = process.argv.slice(2);
const rows = JSON.parse(fs.readFileSync(raw, 'utf8'));
const items = [], flagged = [];
for (const [name, sku, cat, kcal, p, c, f] of rows) {
  const macroKcal = p * 4 + c * 4 + f * 9;
  let fat = f, note;
  // macros should add up to roughly the stated calories; if not, the fat figure is the usual typo
  if (kcal >= 100 && Math.abs(macroKcal - kcal) / kcal > 0.4) {
    const fixed = Math.max(0, Math.round((kcal - p * 4 - c * 4) / 9));
    flagged.push(`${name}: kcal ${kcal}, P${p} C${c} F${f} -> macros = ${Math.round(macroKcal)} kcal; fat set to ${fixed}`);
    fat = fixed; note = 'fat estimated (Pret listing looked wrong)';
  }
  items.push(note ? [name, sku, cat.replace(/\s*\(.*\)$/, ''), kcal, p, c, fat, note] : [name, sku, cat.replace(/\s*\(.*\)$/, ''), kcal, p, c, fat]);
}
fs.writeFileSync(out, JSON.stringify({ source: 'pret.com/en-US product pages', fetched: '2026-12-15', fields: ['name', 'sku', 'category', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'note?'], items }));
console.log(items.length + ' items written');
console.log(flagged.join('\n') || 'no flagged rows');
