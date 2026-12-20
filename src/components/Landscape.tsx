// Four banner tints, picked by position so neighbours differ:
// sand, sage, rose and sky, each with its own accent for the label and icons.
export const TINTS = [
  { sky: "#FBF1E6", far: "#EBD9C6", near: "#D9BFA4", sun: "#E9A06B", accent: "#9C4A1F" },
  { sky: "#EAF3EE", far: "#CFE2D7", near: "#A9C9B7", sun: "#F2D38A", accent: "#2F6B4F" },
  { sky: "#FBEDEE", far: "#F0D3D6", near: "#E2B3B9", sun: "#F4C9A8", accent: "#9B3B4E" },
  { sky: "#ECF1F8", far: "#D3DEEC", near: "#B3C5DD", sun: "#F3D9A4", accent: "#2E4F86" },
] as const;

export type Tint = (typeof TINTS)[number];

// A quiet mountain landscape drawn in a tint: a sun, two ranges and
// a few birds. Decorative only.
export const Landscape = ({ tint }: { tint: Tint }) => (
  <svg
    aria-hidden
    viewBox="0 0 400 160"
    preserveAspectRatio="xMaxYMax slice"
    className="absolute inset-0 w-full h-full"
  >
    <rect width="400" height="160" fill={tint.sky} />
    <circle cx="300" cy="62" r="30" fill={tint.sun} opacity="0.75" />
    <path
      d="M150 160 L215 78 L250 110 L300 52 L345 96 L372 74 L400 98 L400 160 Z"
      fill={tint.far}
    />
    <path d="M210 160 L262 104 L292 128 L332 92 L376 132 L400 118 L400 160 Z" fill={tint.near} />
    <path
      d="M236 34 q4 -4 8 0 q4 -4 8 0 M262 24 q3 -3 6 0 q3 -3 6 0 M214 46 q3 -3 6 0 q3 -3 6 0"
      fill="none"
      stroke={tint.accent}
      strokeOpacity="0.45"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);
