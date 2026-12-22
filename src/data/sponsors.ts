export interface Sponsor {
  name: string;
  url: string;
  /** Served by this site. Without a file, the card shows the name only. */
  logo?: string;
}

/** Organizations that support or run BuddhistAI, in alphabetical order. Never
 *  ranked or sized by amount. Add one only after the project owner confirms it. */
export const SPONSORS_AND_PARTNERS: Sponsor[] = [
  { name: "Buddha Educational Foundation", url: "https://www.budaedu.org/", logo: "/partners/budaedu.png" },
  { name: "Italian Buddhist Union", url: "https://unionebuddhistaitaliana.it/en/", logo: "/partners/ubi.png" },
  { name: "Khyentse Foundation", url: "https://khyentsefoundation.org/" },
  { name: "OpenPecha", url: "https://openpecha.org/", logo: "/partners/openpecha.png" },
  { name: "WeBuddhist", url: "https://webuddhist.com/" },
];
