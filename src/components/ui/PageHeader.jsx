import Link from "next/link";
import { FiArrowLeft } from "react-icons/fi";

/**
 * Consistent page heading used by every tab.
 *
 * icon      optional react-icon component
 * title     page title
 * subtitle  short supporting line
 * actions   right-aligned buttons / badges
 * tabs      optional tab bar rendered under the heading
 * backHref  optional "back" link shown above the title
 */
export default function PageHeader({
  icon: Icon,
  title,
  subtitle,
  actions,
  tabs,
  backHref,
  backLabel = "Back",
  className = "",
}) {
  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          {backHref && (
            <Link
              href={backHref}
              className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-accent transition-colors hover:text-[var(--color-accent-light)]"
            >
              <FiArrowLeft className="h-4 w-4" />
              {backLabel}
            </Link>
          )}
          <h1 className="page-title flex items-center gap-2">
            {Icon && <Icon className="h-6 w-6 shrink-0 text-accent" />}
            <span className="truncate">{title}</span>
          </h1>
          {subtitle && <p className="page-subtitle mt-1">{subtitle}</p>}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            {actions}
          </div>
        )}
      </div>
      {tabs}
    </div>
  );
}
