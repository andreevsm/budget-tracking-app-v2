import * as React from "react";
import { cn } from "cn";

const chevron =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23888aa0' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='m6 9 6 6 6-6'/></svg>\")";

function Select({
  className,
  children,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(
        "h-10 w-full appearance-none rounded-lg border border-input bg-transparent bg-no-repeat py-2 pl-3 pr-10 text-sm transition-colors outline-none [background-image:var(--select-chevron)] [background-position:right_0.75rem_center] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:disabled:bg-input/80",
        className,
      )}
      style={{ ["--select-chevron" as string]: chevron }}
      {...props}
    >
      {children}
    </select>
  );
}

export { Select };
