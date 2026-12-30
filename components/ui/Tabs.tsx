import type { ReactNode } from "react";

export interface TabOption<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
}

interface TabsProps<T extends string> {
  options: TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  fullWidth?: boolean;
  variant?: "default" | "pill";
  className?: string;
  ariaLabel?: string;
}

export function Tabs<T extends string>({
  options,
  value,
  onChange,
  fullWidth = false,
  variant = "default",
  className = "",
  ariaLabel = "Tabs",
}: TabsProps<T>) {
  const isPill = variant === "pill";

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-1 p-1 bg-zinc-100 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 ${
        isPill ? "rounded-full" : "rounded-xl"
      } ${fullWidth ? "w-full grid" : ""} ${className}`}
      style={
        fullWidth
          ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={`h-8 px-3 text-xs font-medium inline-flex items-center justify-center gap-2 transition whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              isPill ? "rounded-full" : "rounded-lg"
            } ${
              active
                ? isPill
                  ? "bg-emerald-500 text-zinc-950 font-semibold shadow-sm shadow-emerald-500/20"
                  : "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm dark:shadow-none"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
