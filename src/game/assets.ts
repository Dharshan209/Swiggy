// Simple SVG foods drawn in code, loaded as images for canvas drawing.

const svg = (body: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96">${body}</svg>`)}`;

export const FOOD_SVGS: string[] = [
  // dumpling
  svg('<path d="M6 30c0-10 8-18 18-18s18 8 18 18c0 4-4 6-18 6S6 34 6 30z" fill="#FFF3D6" stroke="#C9A66B" stroke-width="2"/><path d="M14 20l2 6M22 15l1 8M30 15l-1 8M38 20l-2 6" stroke="#C9A66B" stroke-width="2" stroke-linecap="round"/>'),
  // roti
  svg('<circle cx="24" cy="24" r="18" fill="#F2D49B" stroke="#C99A4B" stroke-width="2"/><circle cx="18" cy="18" r="3" fill="#D8A95A"/><circle cx="30" cy="27" r="3.5" fill="#D8A95A"/><circle cx="20" cy="31" r="2.5" fill="#D8A95A"/>'),
  // idli
  svg('<path d="M6 32c0-12 8-20 18-20s18 8 18 20c0 3-4 4-18 4S6 35 6 32z" fill="#FFFFFF" stroke="#BBB" stroke-width="2"/><path d="M14 24c3-4 7-6 10-6" stroke="#E4E4E4" stroke-width="2" fill="none" stroke-linecap="round"/>'),
  // samosa
  svg('<path d="M24 6L44 38H4z" fill="#E2B15E" stroke="#B07A2A" stroke-width="2" stroke-linejoin="round"/><path d="M16 30l4-8M24 32l0-12M32 30l-4-8" stroke="#B07A2A" stroke-width="2" stroke-linecap="round"/>'),
  // apple
  svg('<path d="M24 14c-10-6-18 2-16 14 2 10 10 16 16 12 6 4 14-2 16-12 2-12-6-20-16-14z" fill="#E5484D" stroke="#A32A2E" stroke-width="2"/><path d="M24 14c0-5 2-8 6-9" stroke="#2F6B3A" stroke-width="3" fill="none" stroke-linecap="round"/>'),
];

// Fast food: Tortu comments when it eats these.
export const JUNK_SVGS: string[] = [
  // burger
  svg('<path d="M6 20c0-8 8-13 18-13s18 5 18 13z" fill="#E0A04A" stroke="#A86B1E" stroke-width="2"/><circle cx="16" cy="13" r="1.3" fill="#FFF3D6"/><circle cx="24" cy="11" r="1.3" fill="#FFF3D6"/><circle cx="32" cy="13" r="1.3" fill="#FFF3D6"/><path d="M5 23h38l-3 4-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3z" fill="#6CBF4B"/><rect x="6" y="27" width="36" height="6" rx="3" fill="#7A3E1D"/><path d="M6 34h36c0 5-6 7-18 7S6 39 6 34z" fill="#E0A04A" stroke="#A86B1E" stroke-width="2"/>'),
  // fries
  svg('<path d="M15 6l2 16M21 4l1 18M27 5l-1 17M33 7l-2 15M18 9l2 13M30 9l-2 13" stroke="#F5C842" stroke-width="4" stroke-linecap="round"/><path d="M10 20h28l-4 22H14z" fill="#E5484D" stroke="#A32A2E" stroke-width="2" stroke-linejoin="round"/><path d="M18 30a6 6 0 0012 0" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>'),
  // pizza slice
  svg('<path d="M6 10c12-5 24-5 36 0L24 44z" fill="#F5C842" stroke="#C99A1B" stroke-width="2" stroke-linejoin="round"/><path d="M6 10c12-5 24-5 36 0" stroke="#C9822B" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="18" cy="18" r="3.5" fill="#D9453F"/><circle cx="29" cy="19" r="3.5" fill="#D9453F"/><circle cx="24" cy="29" r="3" fill="#D9453F"/>'),
];

export const OIL_SVG = svg(
  '<path d="M24 4C24 4 10 22 10 31a14 14 0 0028 0C38 22 24 4 24 4z" fill="#F5D547" stroke="#B89A12" stroke-width="2"/><path d="M17 31a7 7 0 004 6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>',
);

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(img); // draw nothing rather than crash
    img.src = src;
  });
}

export interface GameImages {
  foods: HTMLImageElement[];
  junk: HTMLImageElement[];
  oil: HTMLImageElement;
  tortu: HTMLImageElement;
}

export async function loadGameImages(): Promise<GameImages> {
  const [foods, junk, oil, tortu] = await Promise.all([
    Promise.all(FOOD_SVGS.map(load)),
    Promise.all(JUNK_SVGS.map(load)),
    load(OIL_SVG),
    load('/mascot/teacup.webp'),
  ]);
  return { foods, junk, oil, tortu };
}
