// Pipe a JSON array of enabled {slug,subs} rows ordered by pos,name to stdin.
// Produces a one-time migration. Existing catalogs are never dropped.
import { readFileSync } from "node:fs";
import { areas, catalogSeeds, sampleSQL } from "../src/catalog";
const seeds = catalogSeeds(JSON.parse(readFileSync(0, "utf8")));
const quote = (s: string) => "'" + s.replaceAll("'", "''") + "'";
console.log(
  sampleSQL
    .replace("$1", () => quote(JSON.stringify(seeds)))
    .replace("$2", () => "array[" + areas.map(quote).join(",") + "]") + ";",
);
