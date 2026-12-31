// Build from the official Amazon Berkeley Objects metadata. No seller data.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const source = "https://amazon-berkeley-objects.s3.amazonaws.com/";
const out = "public/products";
mkdirSync(".work", { recursive: true });
mkdirSync(out, { recursive: true });
function lines(local, remote) {
  const path = ".work/" + local;
  if (!existsSync(path))
    execFileSync("curl", [
      "-fsSL",
      "--retry",
      "3",
      source + remote,
      "-o",
      path,
    ]);
  return gunzipSync(readFileSync(path)).toString().trim().split(/\r?\n/);
}
const photos = new Map();
const originals = new Map();
const reviewed = JSON.parse(readFileSync("scripts/reviewed-covers.json", "utf8"));
const covers = {};
for (const line of lines("abo.csv.gz", "images/metadata/images.csv.gz").slice(
  1,
)) {
  const [id, h, w, path] = line.split(",");
  const key = path.match(/^([a-f0-9]{2})\/\1([a-f0-9]{6})\.jpg$/);
  if (key) originals.set(id, key[1] + key[2]);
  if (Math.min(+h, +w) < 350 || Math.max(h, w) / Math.min(h, w) > 2.4) continue;
  if (key) photos.set(id, key[1] + key[2]);
}
const groups = [
  ["Furniture", /CHAIR|SOFA|TABLE$|DESK|FURNITURE|CABINET|SHELF|OTTOMAN/],
  ["Footwear", /SHOE|BOOT|SANDAL|SLIPPER/],
  ["Home & garden", /HOME|BED|RUG|GARDEN|LAMP|LIGHT|PILLOW|MATTRESS|CURTAIN/],
  [
    "Electronics",
    /ELECTRON|COMPUTER|HEADPHONE|CABLE|SPEAKER|CAMERA|AUDIO|BATTERY|PHONE|KEYBOARD|CHARGER/,
  ],
  [
    "Kitchen & groceries",
    /GROCERY|KITCHEN|COOK|DINNER|DISH|BOTTLE|CUP|PLATE|GLASS|KNIFE/,
  ],
  [
    "Fashion",
    /BAG|RING|NECKLACE|WATCH|BRACELET|HAT|SHIRT|DRESS|APPAREL|PANT|COAT|JACKET|SCARF|JEWEL|CLOTHING/,
  ],
  ["Sports & outdoors", /SPORT|OUTDOOR|FITNESS|BIKE|CAMP/],
  ["Tools & office", /TOOL|OFFICE|HARDWARE|SUPPLY|AUTO|PAPER/],
  ["Pets", /PET_|DOG_|CAT_/],
  ["Other products", /./],
].map(([name, test]) => ({ name, test, items: [] }));
const seen = new Set(),
  products = new Set();
const target = 200000;
for (const part of "0123456789abcdef") {
  for (const line of lines(
    "meta" + part + ".gz",
    "listings/metadata/listings_" + part + ".json.gz",
  )) {
    const x = JSON.parse(line),
      type = x.product_type?.[0]?.value;
    if (
      !type ||
      /CELLULAR_PHONE_CASE|BOOK|MOVIE|DIGITAL|SOFTWARE|ADULT|UNDERWEAR|LINGERIE|MEDICINE|WALL_ART|POSTER/.test(
        type,
      ) ||
      products.has(x.item_id)
    )
      continue;
    const title =
      x.item_name?.find((t) => t.language_tag?.startsWith("en"))?.value ||
      type.toLowerCase().replaceAll("_", " ");
    if (
      !title ||
      /sexual|erotic|lingerie|nude|condom|vibrator|bikini/i.test(title)
    )
      continue;
    const keys = [
      ...new Set(
        [x.main_image_id, ...(x.other_image_id || [])]
          .map((id) => photos.get(id))
          .filter((k) => k && !seen.has(k)),
      ),
    ].slice(0, target - seen.size);
    if (!keys.length) continue;
    // Keep the stable first gallery key (also used for listing URLs).
    // A shared or small main photograph can still be the best cover.
    const cover = originals.get(x.main_image_id) || reviewed[keys[0]];
    if (cover && cover !== keys[0]) {
      assert([x.main_image_id, ...(x.other_image_id || [])].some(id => originals.get(id) === cover));
      covers[keys[0]] = cover;
    }
    products.add(x.item_id);
    keys.forEach((k) => seen.add(k));
    groups
      .find((g) => g.test.test(type))
      .items.push([title.replace(/\s+/g, " ").slice(0, 130), keys]);
  }
  console.log(part, products.size, seen.size);
  if (seen.size === target) break;
}
assert.equal(seen.size, target);
writeFileSync(out + "/covers.json", JSON.stringify(covers, null, 2) + "\n");
const index = groups
  .filter((g) => g.items.length)
  .map(({ name, items }, i) => {
    const count = items.reduce((n, r) => n + r[1].length, 0);
    writeFileSync(out + "/" + i + ".json", JSON.stringify(items));
    return { name, products: items.length, count };
  });
writeFileSync(out + "/index.json", JSON.stringify(index, null, 2) + "\n");
