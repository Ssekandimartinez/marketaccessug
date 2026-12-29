import type { Row } from "./core";

// Keep existing preview databases usable without rebuilding saved sample ads.
const subjects: Record<string, string[]> = {
  Cars: ["hatchback", "car", "car2", "car3", "car6"],
  "Bicycles & accessories": ["roadbike", "cycle", "bike3"],
  "Living room": ["sofa", "lounge", "room5", "living", "room3"],
  "Rental apartments": ["apartment", "house4", "room5", "room3"],
  Bedroom: ["bed"],
  Smartphones: ["handsets", "mobile", "phone2", "phone3", "phone4"],
  Phones: ["mobile", "phone5"],
  "Laptops & notebooks": ["notebook", "laptop4", "laptop5", "laptop6"],
  Computers: ["laptop6", "notebook", "computer", "laptop4"],
  "PC accessories & software": ["mouse"],
  Photography: ["camera", "camera2"],
  "Women's shoes": ["trainers", "shoe2", "sneaker"],
  "Men's shoes": ["shoe3", "shoe2", "sneaker"],
};

export function demoImages(row: Row): string[] {
  if (!row.demo || row.images[0]?.startsWith("https://") || row.images.length !== 1 || row.demoCategory) return row.images;
  const choices = row.sub === "Office" && row.category === "home-living"
    ? ["seat"]
    : row.title.startsWith("Acoustic guitar") ? ["guitars", "guitar"]
    : row.title.startsWith("Bluetooth speaker") ? ["speaker"]
    : subjects[row.sub];
  if (!Array.isArray(choices)) return row.images;
  const index = row.sponsored ? 0 : (parseInt(row.id, 16) || 0) % choices.length;
  return ["/catalog/" + choices[index] + ".webp"];
}
