import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Link } from "react-router-dom";

// Tailwind styles for the docs' own Markdown: headings, tables and code.
const components: Components = {
  h3: ({ children }) => (
    <h3 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100 mt-8 mb-3 first:mt-0">
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="text-base font-semibold text-neutral-800 dark:text-neutral-100 mt-6 mb-2">{children}</h4>
  ),
  h5: ({ children }) => (
    <h5 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100 mt-5 mb-2">{children}</h5>
  ),
  h6: ({ children }) => (
    <h6 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100 mt-4 mb-2">{children}</h6>
  ),
  p: ({ children }) => <p className="my-3 first:mt-0 last:mb-0 leading-relaxed">{children}</p>,
  ul: ({ children }) => <ul className="my-3 ml-5 list-disc space-y-1.5">{children}</ul>,
  ol: ({ children }) => <ol className="my-3 ml-5 list-decimal space-y-1.5">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  strong: ({ children }) => (
    <strong className="font-semibold text-neutral-800 dark:text-neutral-100">{children}</strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  a: ({ href, children }) => href?.startsWith("/docs?") || href?.startsWith("/docs#") ? (
    <Link to={href} className="font-medium text-primary-600 dark:text-primary-400 underline underline-offset-2">{children}</Link>
  ) : (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-primary-600 dark:text-primary-400 underline underline-offset-2"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-4 rounded-r-lg border-l-4 border-amber-500 bg-amber-50 dark:bg-amber-900/20 px-4 py-3 [&>p]:my-0">
      {children}
    </blockquote>
  ),
  pre: ({ children }) => (
    <pre className="my-4 overflow-x-auto rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900 p-4 text-sm leading-relaxed [&>code]:bg-transparent [&>code]:p-0">
      {children}
    </pre>
  ),
  code: ({ children }) => (
    <code className="rounded bg-neutral-100 dark:bg-neutral-900 px-1 py-0.5 font-mono text-[0.9em]">
      {children}
    </code>
  ),
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto rounded-lg border border-neutral-200 dark:border-neutral-700">
      <table className="w-full text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-neutral-100 dark:bg-neutral-900">{children}</thead>,
  th: ({ children }) => (
    <th className="px-3 py-2 text-left font-semibold text-neutral-700 dark:text-neutral-200">{children}</th>
  ),
  td: ({ children }) => (
    <td className="border-t border-neutral-200 dark:border-neutral-700 px-3 py-2 align-top">{children}</td>
  ),
};

// The docs' own Markdown (not user content), with tables and fenced code.
const DocsMarkdown = ({ text }: { text: string }) => (
  <div className="text-neutral-700 dark:text-neutral-300 break-words">
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {text}
    </ReactMarkdown>
  </div>
);

export default DocsMarkdown;
