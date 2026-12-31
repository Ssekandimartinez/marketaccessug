import type { Row } from "./core";
import { subjects } from "./demo-photos";
import covers from "../public/products/covers.json";
import guides from "../public/products/size-guides.json";

// Strip only suffixes added by the sample generator. Similar categories
// (e.g. a phone and a charging kit) must never share a fallback pool.
export function subjectPhotos(title: string): string[] | undefined {
  const base = title.split(" - ")[0]
    .replace(/ (?:\d+GB(?: RAM, \d+(?:GB|TB) SSD)?|20\d\d (?:automatic|manual|petrol))$/, "");
  return Object.hasOwn(subjects, base) ? subjects[base] : undefined;
}

export function demoTitle(row: Row): string {
  const key = row.id.slice(0, 8);
  if (row.demo && row.id.endsWith("-ab00-4000-8000-000000000001") && Object.hasOwn(guides, key))
    return guides[key as keyof typeof guides];
  return row.title;
}

export function demoImages(row: Row): string[] {
  const images: string[] = row.images;
  if (!row.demo || row.demoCategory || !images.length) return images;
  const first = images[0];
  if (first.startsWith("https://")) {
    // The original first key is also the permanent listing ID. Change
    // display order only, keeping saved listings and conversations intact.
    const key = first.match(/\/([a-f0-9]{8})\.jpg$/)?.[1];
    if (!key || !Object.hasOwn(covers, key)) return images;
    const cover = covers[key as keyof typeof covers];
    const url = first.replace(/\/..\/[a-f0-9]{8}\.jpg$/, "/" + cover.slice(0, 2) + "/" + cover + ".jpg");
    return [url, ...images.filter(x => x !== url)];
  }
  const choices = subjectPhotos(row.title);
  if (!choices) return images;
  const index = row.sponsored ? 0 : parseInt(row.id.slice(0, 8), 16) % choices.length;
  return ["/catalog/" + choices[index] + ".webp"];
}
