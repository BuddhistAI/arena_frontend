export interface Sponsor {
  name: string;
  url: string;
  /** Served by this site (public/partners/). */
  logo: string;
  /** Height in pixels. Wide logos are lower and compact ones higher, so that
   *  all look the same size. */
  height: number;
}

/** Organizations that support BuddhistAI: the main sponsor first (project
 *  owner, 2026-12-22), then the others in alphabetical order. Never sized by amount. Add one only after the project owner confirms it. */
export const SPONSORS: Sponsor[] = [
  { name: "Italian Buddhist Union", url: "https://unionebuddhistaitaliana.it/en/", logo: "/partners/ubi.png", height: 60 },
  { name: "Buddha Educational Foundation", url: "https://www.budaedu.org/", logo: "/partners/budaedu.png", height: 42 },
  { name: "Khyentse Foundation", url: "https://khyentsefoundation.org/", logo: "/partners/khyentse-foundation.svg", height: 40 },
];

/** The partner that does the day-to-day work. */
export const EXECUTING_PARTNER: Sponsor = { name: "WeBuddhist", url: "https://webuddhist.com/", logo: "/partners/webuddhist.webp", height: 38 };
