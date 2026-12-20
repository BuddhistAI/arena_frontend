import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import DocsMarkdown from "./DocsMarkdown";
import index from "../../content/docs/reference.md?raw";
import manifest from "../../content/docs/reference/manifest.json";

const articles = import.meta.glob<string>("../../content/docs/reference/**/*.md", {
  query: "?raw",
  import: "default",
});
const articlePaths = new Set(manifest.map(({ path }) => path));

const headingSlug = (text: string) => text.toLowerCase().trim()
  .replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s+/g, "-");

export default function ReferenceDocs() {
  const [params] = useSearchParams();
  const path = params.get("article");
  const heading = params.get("heading");
  const container = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState<{ path: string; text?: string; error?: boolean } | null>(null);

  useEffect(() => {
    if (!path || !articlePaths.has(path)) return;
    let cancelled = false;
    const load = articles[`../../content/docs/reference/${path}`];
    if (load) {
      load().then(text => { if (!cancelled) setLoaded({ path, text }); })
        .catch(() => { if (!cancelled) setLoaded({ path, error: true }); });
    }
    return () => { cancelled = true; };
  }, [path]);

  useEffect(() => {
    if (!path || loaded?.path !== path) return;
    const target = heading && [...(container.current?.querySelectorAll("h3,h4,h5,h6") ?? [])]
      .find(el => headingSlug(el.textContent ?? "") === heading);
    if (target) target.scrollIntoView({ block: "start" });
    else document.getElementById("reference")?.scrollIntoView({ block: "start" });
  }, [path, heading, loaded]);

  if (!path) return <DocsMarkdown text={index} />;
  const current = loaded?.path === path ? loaded : null;
  const article = manifest.find(entry => entry.path === path);
  return (
    <div ref={container}>
      <div className="mb-5 flex flex-wrap gap-x-4 gap-y-2 items-center text-sm">
        <Link to="/docs#reference" className="font-medium text-primary-600 dark:text-primary-400">← All reference articles</Link>
        {article && <a href={`/llms/reference/${article.path}`} className="text-neutral-600 dark:text-neutral-400" target="_blank" rel="noopener noreferrer">Markdown</a>}
      </div>
      {!article || current?.error ? <p role="status">This reference article could not be loaded.</p>
        : !current?.text ? <p role="status">Loading…</p>
          : <>
            <h3 className="text-xl font-semibold mb-4">{article.title}</h3>
            <DocsMarkdown text={current.text.replace(/^# [^\r\n]+\r?\n+/, "").replace(/^(#{2,6}) /gm, (_, hashes: string) => "#".repeat(Math.min(6, hashes.length + 2)) + " ")} />
          </>}
    </div>
  );
}
