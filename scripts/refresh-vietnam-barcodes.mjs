import { writeFile } from "node:fs/promises";

const source = new URL("https://search.openfoodfacts.org/search");
source.searchParams.set("q", 'countries:"en:vietnam"');
source.searchParams.set("sort_by", "code");
source.searchParams.set("page_size", "1000");
for (const field of ["code", "countries", "obsolete", "product_name", "product_name_vi", "product_name_en", "brands", "quantity", "serving_size", "serving_quantity", "serving_quantity_unit", "product_quantity_unit", "last_modified_t", "nutriments"]) {
  source.searchParams.append("fields", field);
}

const supportedNutrients = /^(energy-kcal|energy-kj|proteins|carbohydrates|fat|fiber|sugars|sodium|calcium|iron|potassium|magnesium|zinc|vitamin-[acdek]|vitamin-b6|vitamin-b12|folates)_100g$/;
const clean = (value) => typeof value === "string" && value.trim() ? value.trim() : undefined;
const validGtin = (value) => {
  if (!/^(?:\d{8}|\d{12,14})$/.test(value)) return false;
  return [...value].reverse().reduce((sum, digit, index) => sum + Number(digit) * (index % 2 ? 3 : 1), 0) % 10 === 0;
};
const keyOf = (value) => value.padStart(14, "0");
const products = new Map();
const seen = new Set();
let pages = 1;

for (let page = 1; page <= pages; page++) {
  const url = new URL(source);
  url.searchParams.set("page", String(page));
  const response = await fetch(url, {
    headers: { "User-Agent": "GymLocal/0.7 (https://github.com/luutru433-coder/gym-local)" },
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) throw new Error(`Open Food Facts page ${page} failed: ${response.status}`);
  const result = await response.json();
  if (page === 1) pages = result.page_count;
  if (!Number.isInteger(pages) || pages < 1 || pages > 10 || result.page_count !== pages || result.timed_out || !result.is_count_exact || !Array.isArray(result.hits)) {
    throw new Error("Unexpected Open Food Facts pagination; did not write the catalog");
  }
  for (const hit of result.hits) {
    if (seen.has(hit.code)) throw new Error("Duplicate source row; retry the catalog refresh");
    seen.add(hit.code);
    if (hit.obsolete || !hit.countries?.includes("en:vietnam") || !validGtin(hit.code)) continue;
    const name = clean(hit.product_name) ?? clean(hit.product_name_vi) ?? clean(hit.product_name_en);
    if (!name) continue;
    const nutrients = Object.fromEntries(Object.entries(hit.nutriments ?? {})
      .filter(([key, value]) => supportedNutrients.test(key) && Number.isFinite(value) && value >= 0)
      .sort(([a], [b]) => a.localeCompare(b)));
    const brand = hit.brands?.map((value) => value.replace(/^xx:/, "")).join(", ") || undefined;
    const product = {
      code: hit.code,
      product_name: name,
      brands: brand,
      quantity: clean(hit.quantity),
      serving_size: clean(hit.serving_size),
      serving_quantity: hit.serving_quantity > 0 && hit.serving_quantity_unit === "g" ? hit.serving_quantity : undefined,
      serving_quantity_unit: clean(hit.serving_quantity_unit),
      product_quantity_unit: clean(hit.product_quantity_unit),
      nutriments: Object.keys(nutrients).length ? nutrients : undefined,
      last_modified_t: Number.isInteger(hit.last_modified_t) && hit.last_modified_t > 0 ? hit.last_modified_t : undefined
    };
    const key = keyOf(hit.code);
    const previous = products.get(key);
    if (!previous || (product.last_modified_t ?? 0) > (previous.last_modified_t ?? 0)) products.set(key, product);
  }
  if (page === pages && seen.size !== result.count) throw new Error("Catalog count did not match the source; retry the refresh");
}

const retrievedAt = new Date().toISOString().slice(0, 10);
if (!products.size) throw new Error("The Vietnam catalog is empty");
const metadata = {
  source: "Open Food Facts contributors",
  sourceUrl: "https://world.openfoodfacts.org",
  license: "ODbL-1.0",
  licenseUrl: "https://opendatacommons.org/licenses/odbl/1.0/",
  retrievedAt
};
const rows = [...products.entries()].sort(([a], [b]) => a.localeCompare(b))
  .map(([barcode, product]) => `    ${JSON.stringify(barcode)}: ${JSON.stringify(product)}`);
const catalog = `${JSON.stringify(metadata, null, 2).slice(0, -2)},\n  "products": {\n${rows.join(",\n")}\n  }\n}`;
await writeFile(new URL("../public/barcodes-vietnam.json", import.meta.url), `${catalog}\n`);
console.log(`Saved ${products.size} Vietnam-market barcodes (${Buffer.byteLength(catalog)} bytes)`);
