import { readFile, writeFile } from "node:fs/promises";
const source = new URL("../../art-shop.json", import.meta.url);
const items = JSON.parse(await readFile(source, "utf8"));
await writeFile(new URL("../js/art-shop-catalog.js", import.meta.url), "// Generated from src/main/resources/art-shop.json. Run scripts/sync-art-shop-catalog.mjs after changes.\nexport const SHOP_ARTS = " + JSON.stringify(items, null, 2) + ";\n");
console.log(`Synced ${items.length} shop artworks.`);
