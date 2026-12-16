const MAX = 100;

const cut = (name: string, room: number) => Array.from(name).slice(0, room).join("").trim();

/** A name not used yet: "translation-v1" is followed by "translation-v2". */
export function nextVersionName(name: string, taken: string[]) {
  const used = new Set(taken.map(item => item.trim().toLowerCase()));
  const versioned = name.trim().match(/^(.+?)([\s_-]*v)(\d{1,6})$/i);
  const [base, separator] = versioned ? [versioned[1], versioned[2]] : [name.trim(), "-v"];
  for (let version = versioned ? Number(versioned[3]) + 1 : 2; ; version++) {
    const suffix = separator + version;
    const next = cut(base, MAX - suffix.length) + suffix;
    if (!used.has(next.toLowerCase())) return next;
  }
}

/** A name for a new skill, from its ZIP file name or GitHub folder. */
export function suggestedName(source: string, taken: string[]) {
  const last = source.trim().split(/[?#]/)[0].replace(/\/+$/, "").replace(/\/SKILL\.md$/i, "").split("/").pop() ?? "";
  const name = cut(last.replace(/\.(zip|git)$/i, ""), MAX);
  if (!name) return "";
  return taken.some(item => item.trim().toLowerCase() === name.toLowerCase())
    ? nextVersionName(name, taken)
    : name;
}
