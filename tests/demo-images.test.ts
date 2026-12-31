import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { areas, catalogSeeds, sampleSQL } from "../src/catalog";
import { demoImages, demoTitle, subjectPhotos } from "../src/demo-images";
import { subjects } from "../src/demo-photos";
import { demoCredits } from "../src/demo-credits";
import { local } from "../src/local";
import covers from "../public/products/covers.json";

test("all sample titles have reviewed, credited photos regardless of old category defaults", async () => {
  const { pg } = await local(".work/photos-" + crypto.randomUUID());
  try {
    const cats = await pg.query<{slug:string; subs:string[]}>("select slug,subs from categories where enabled");
    const seeds = catalogSeeds(cats.rows);
    const credited = new Set(demoCredits.map(([name]) => name));
    assert.equal(seeds.length, 170);
    // Exercise the actual SQL suffixes and stored cover for each seed.
    await pg.query(sampleSQL.replace("generate_series(0,999)", "generate_series(0,19)"),
      [JSON.stringify(seeds), areas]);
    const generated = await pg.query<{title:string; images:string[]}>("select title,images from preview_samples");
    assert.equal(generated.rows.length, seeds.length * 20);
    for (const row of generated.rows) {
      const options = subjectPhotos(row.title);
      assert.ok(options, row.title);
      assert.equal(row.images[0], "/catalog/" + options[0] + ".webp", row.title);
    }
    for (const {title, cover} of seeds) {
      const choices = subjects[title];
      assert.ok(choices?.length, title);
      assert.equal(cover, choices[0]);
      for (const name of choices) {
        assert.ok(existsSync("public/catalog/" + name + ".webp"), name);
        if (name.startsWith("demo-")) assert.ok(credited.has(name), name);
      }
      for (let n=0; n<1000; n++) {
        const row = { title: title + " - Kampala", id: n.toString(16).padStart(8,"0"),
          demo: true, sponsored: n === 0, images: ["/catalog/unrelated.webp"] };
        assert.ok(choices.some(key => demoImages(row)[0] === "/catalog/" + key + ".webp"), title);
      }
    }
  } finally { await pg.close(); }
  assert.deepEqual(subjectPhotos("Wi-Fi tablet 256GB - Jinja"), ["demo-wi-fi-tablet"]);
  assert.deepEqual(subjectPhotos("Graduate trainee - day shift - Kira"), ["study"]);
  assert.deepEqual(subjectPhotos("Office laptop 16GB RAM, 1TB SSD - Gulu"), ["laptop6"]);
  assert.deepEqual(subjectPhotos("Petrol car 2016 petrol - Kira"), subjects["Petrol car"]);
  assert.deepEqual(demoImages({demo:false, images:["private"], title:"Farm tool set"}), ["private"]);
});

test("imported product galleries keep their IDs, originals and selected cover", () => {
  const photo = (key:string) => "https://amazon-berkeley-objects.s3.amazonaws.com/images/small/" + key.slice(0,2) + "/" + key + ".jpg";
  const seen = new Set<string>();
  let pictures = 0, selected = 0;
  for (let i=0; i<10; i++) {
    const products: [string,string[]][] = JSON.parse(readFileSync("public/products/" + i + ".json","utf8"));
    for (const [title,keys] of products) {
      const key = keys[0];
      assert.ok(!seen.has(key));
      seen.add(key);
      const images = keys.map(photo);
      const row = { title, demo:true, images, id:key + "-ab00-4000-8000-000000000001" };
      const ordered = demoImages(row);
      const cover = (covers as Record<string,string>)[key];
      if (cover) selected++;
      assert.equal(ordered[0], photo(cover || key));
      assert.equal(images[0], photo(key));
      assert.equal(new Set(ordered).size, ordered.length);
      assert.ok(images.every(image => ordered.includes(image)));
      if (key === "5611839a") assert.match(demoTitle(row), /sizing chart/);
      pictures += keys.length;
    }
  }
  assert.equal(seen.size, 47611);
  assert.equal(pictures, 200000);
  assert.equal(selected, Object.keys(covers).length);
});
