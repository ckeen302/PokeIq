import { cn } from "@/lib/utils";

/**
 * HUD-style section heading ("BASE STATS"). No "01 //" number: the sections are not a sequence, and pages
 * without numbers would read differently from pages with them. `index` is still accepted from callers and ignored.
 */
export function HudHeading({
  title,
  aside,
  className,
  as: Tag = "h2",
  id,
}: {
  index?: string | number;
  title: string;
  aside?: React.ReactNode;
  className?: string;
  as?: "h1" | "h2" | "h3";
  id?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-2 border-b border-foreground/[0.07] pb-2", className)}>
      <Tag id={id} className="flex items-baseline gap-3 font-display text-xl font-bold uppercase tracking-[0.06em] sm:text-2xl">
        {title}
      </Tag>
      {aside && <div className="hud-label normal-case tracking-wider">{aside}</div>}
    </div>
  );
}
