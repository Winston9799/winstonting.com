import type { ReactNode } from "react";

/**
 * The site's one heading format: gold title with a small grey line under it.
 * Every section and page uses it, so change the look here and it changes
 * everywhere. Only the homepage's opening title (over the video) is different.
 * Use as="h1" for a page's main title.
 */
export default function SectionHeading({ as: Tag = "h2", title, children, className = "" }: {
  as?: "h1" | "h2";
  title: ReactNode;
  /** The line under the title. */
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`text-center ${className}`}>
      <Tag className="text-3xl md:text-4xl font-semibold tracking-tight leading-tight bg-[linear-gradient(120deg,#fff_0%,#f3e7c4_25%,#f6be39_60%,#d4a017_90%)] bg-clip-text text-transparent">
        {title}
      </Tag>
      <p className="text-sm text-neutral-300 text-balance mt-3">{children}</p>
    </div>
  );
}
