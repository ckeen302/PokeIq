import { cn } from "@/lib/utils";

/**
 * A home section's heading in the site's HUD style (display type, capitals), over a
 * hairline on wider screens. `aside` sits on the
 * right (under the heading on a phone), `action` is a link at the far right.
 */
export function HomeHeading({ id, title, aside, action, className }: { id: string; title: React.ReactNode; aside?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-2 flex flex-wrap items-end justify-between gap-x-4 gap-y-1 md:mb-5 md:border-b md:border-foreground/[0.07] md:pb-2", className)}>
      <h2 id={id} className="font-display text-xl font-bold uppercase leading-tight tracking-[0.06em] md:text-2xl">
        {title}
      </h2>
      {(aside || action) && (
        <div className="flex min-h-5 items-center gap-4 max-md:w-full max-md:justify-between">
          {aside}
          {action}
        </div>
      )}
    </div>
  );
}
