import ReactMarkdown, { type Components, type Options } from "react-markdown";
import { showSegments } from "../utils/segments";

// Tailwind styles for the markdown elements a model's answer uses. Raw HTML
// in the text is not rendered (react-markdown's default), so a model's
// output cannot inject markup into the page.
const components: Components = {
  h1: ({ children }) => <h1 className="text-xl font-semibold mt-4 mb-2 first:mt-0">{children}</h1>,
  h2: ({ children }) => <h2 className="text-lg font-semibold mt-4 mb-2 first:mt-0">{children}</h2>,
  h3: ({ children }) => <h3 className="text-base font-semibold mt-3 mb-1.5 first:mt-0">{children}</h3>,
  h4: ({ children }) => <h4 className="font-semibold mt-3 mb-1 first:mt-0">{children}</h4>,
  p: ({ children }) => <p className="my-2 first:mt-0 last:mb-0 leading-relaxed">{children}</p>,
  ul: ({ children }) => <ul className="my-2 ml-5 list-disc space-y-1">{children}</ul>,
  ol: ({ children }) => <ol className="my-2 ml-5 list-decimal space-y-1">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  blockquote: ({ children }) => (
    <blockquote className="my-2 border-l-4 border-neutral-300 dark:border-neutral-600 pl-3 text-neutral-600 dark:text-neutral-300">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-4 border-neutral-200 dark:border-neutral-700" />,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-blue-600 dark:text-blue-400 underline"
    >
      {children}
    </a>
  ),
  pre: ({ children }) => (
    <pre className="my-2 overflow-x-auto rounded-lg bg-neutral-100 dark:bg-neutral-900 p-3 text-sm">
      {children}
    </pre>
  ),
  code: ({ children }) => (
    <code className="rounded bg-neutral-100 dark:bg-neutral-900 px-1 py-0.5 text-[0.9em]">
      {children}
    </code>
  ),
};

// A model's output, rendered as markdown, or as numbered segments with their
// line breaks where it is a segmentation.
const MarkdownText = ({
  text,
  segmented = false,
  rehypePlugins,
}: {
  text: string;
  segmented?: boolean;
  rehypePlugins?: Options["rehypePlugins"];
}) => (
  <div className="text-neutral-800 dark:text-neutral-100 break-words">
    <ReactMarkdown components={components} rehypePlugins={segmented ? [[showSegments, { source: text }], ...(rehypePlugins ?? [])] : rehypePlugins}>{text}</ReactMarkdown>
  </div>
);

export default MarkdownText;
