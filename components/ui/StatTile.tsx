import type { ReactNode } from "react";
import { Card } from "./Card";

interface StatTileProps {
  label: string;
  value: ReactNode;
  unit?: string;
  subtext?: ReactNode;
  badge?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function StatTile({
  label,
  value,
  unit,
  subtext,
  badge,
  icon,
  className = "",
}: StatTileProps) {
  return (
    <Card padding="sm" className={`flex flex-col justify-between gap-2 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
          {label}
        </span>
        {icon && (
          <span className="text-emerald-600 dark:text-emerald-400">{icon}</span>
        )}
      </div>
      <div className="flex items-baseline gap-2 flex-wrap tabular-nums">
        <span className="text-2xl font-semibold text-zinc-900 dark:text-white">
          {value}
        </span>
        {unit && (
          <span className="text-xs text-zinc-600 dark:text-zinc-400">{unit}</span>
        )}
        {badge}
      </div>
      {subtext && (
        <div className="text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
          {subtext}
        </div>
      )}
    </Card>
  );
}
