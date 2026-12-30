import type { InputHTMLAttributes, SelectHTMLAttributes } from "react";

const CONTROL_BASE =
  "w-full h-10 bg-white dark:bg-[#09090b] border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 dark:placeholder-zinc-400 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:border-emerald-500";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
}

export function Input({
  label,
  hint,
  id,
  className = "",
  ...props
}: InputProps) {
  return (
    <div className="space-y-1">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-medium text-zinc-700 dark:text-zinc-200"
        >
          {label}
        </label>
      )}
      <input id={id} className={`${CONTROL_BASE} ${className}`} {...props} />
      {hint && <p className="text-xs text-zinc-600 dark:text-zinc-400">{hint}</p>}
    </div>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
}

export function Select({
  label,
  hint,
  id,
  className = "",
  children,
  ...props
}: SelectProps) {
  return (
    <div className="space-y-1">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-medium text-zinc-700 dark:text-zinc-200"
        >
          {label}
        </label>
      )}
      <select
        id={id}
        className={`${CONTROL_BASE} py-0 leading-normal cursor-pointer truncate ${className}`}
        {...props}
      >
        {children}
      </select>
      {hint && <p className="text-xs text-zinc-600 dark:text-zinc-400">{hint}</p>}
    </div>
  );
}
