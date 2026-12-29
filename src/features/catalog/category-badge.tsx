import type { CategoryColor } from "@/db/schema";
import { CATEGORY_COLORS } from "./categories";

/** The stamp with a category's short text, in its colour. */
export function CategoryBadge({
  badge,
  color,
  className = "",
}: {
  badge: string;
  color: CategoryColor;
  className?: string;
}) {
  // Orders made before categories were saved with them have no text.
  if (!badge) return null;
  return (
    <span className={`stamp ${className} ${CATEGORY_COLORS[color].className}`}>
      {badge}
    </span>
  );
}
