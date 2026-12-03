import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";

/**
 * Section heading with an optional "view all" link or custom action.
 */
export default function SectionHeader({
  title,
  subtitle,
  action,
  href,
  actionLabel = "View all",
  icon: Icon,
  iconClassName = "text-muted",
  className = "",
}) {
  return (
    <div className={`mb-3 flex flex-wrap items-center justify-between gap-2 ${className}`}>
      <div className="min-w-0">
        <h2 className="section-title flex items-center gap-2">
          {Icon && <Icon className={`h-4 w-4 ${iconClassName}`} />}
          <span className="truncate">{title}</span>
        </h2>
        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
      </div>
      {action}
      {!action && href && (
        <Link
          href={href}
          className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
        >
          {actionLabel}
          <FiArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}
