import type { ReactNode } from "react";

/**
 * The site's one heading format: centred gold title with a small light-grey
 * line under it. Every section and page uses it, so change the look here and it
 * changes everywhere. Use as="h1" for a page's main title; `hero` is the larger
 * size for the homepage's opening title over the video.
 */
export default function SectionHeading({ as: Tag = "h2", title, children, hero = false, className = "" }: {
  as?: "h1" | "h2";
  title: ReactNode;
  /** The line under the title. */
  children: ReactNode;
  hero?: boolean;
  className?: string;
}) {
  return (
    <div className={`text-center ${className}`}>
      {/* Hero: scales with the phone's width so the title stays on one line. */}
      <Tag className={`${hero ? "text-[clamp(1.625rem,8.6vw,2.375rem)] sm:text-5xl md:text-6xl drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)]" : "text-3xl md:text-4xl"} font-semibold tracking-tight leading-tight`}>
        {/* The gradient spans the words themselves, so short and long titles get the same white-to-gold.
            The side padding keeps letters that lean out, like J, from being cut off. */}
        <span className="inline-block px-[0.15em] -mx-[0.15em] bg-[linear-gradient(120deg,#fff_0%,#f3e7c4_25%,#f6be39_60%,#d4a017_90%)] bg-clip-text text-transparent">
          {title}
        </span>
      </Tag>
      <p className={`${hero ? "text-base md:text-xl mt-4" : "text-sm mt-3"} text-neutral-300 text-balance`}>{children}</p>
    </div>
  );
}
