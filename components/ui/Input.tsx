import type { InputHTMLAttributes, SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";

const CONTROL_BASE =
  "w-full h-10 bg-[#09090b] border border-zinc-800 rounded-xl px-3 text-sm text-zinc-100 placeholder-zinc-400 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:border-emerald-500";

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
          className="block text-xs font-medium text-zinc-200"
        >
          {label}
        </label>
      )}
      <input id={id} className={`${CONTROL_BASE} ${className}`} {...props} />
      {hint && <p className="text-xs text-zinc-400">{hint}</p>}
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
          className="block text-xs font-medium text-zinc-200"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={id}
          className={`${CONTROL_BASE} appearance-none [-webkit-appearance:none] [-moz-appearance:none] bg-none pr-8 cursor-pointer ${className}`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="w-4 h-4 text-zinc-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
        />
      </div>
      {hint && <p className="text-xs text-zinc-400">{hint}</p>}
    </div>
  );
}
