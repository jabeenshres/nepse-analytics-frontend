import { FiAlertTriangle } from "react-icons/fi";

/**
 * Shared inline error banner. Mirrors the danger tokens in both themes.
 */
export default function ErrorBanner({ title = "Something went wrong", message, className = "" }) {
  return (
    <div
      className={`card flex items-start gap-3 border-[var(--color-danger)] p-4 ${className}`}
      style={{ background: "var(--color-danger-bg)" }}
      role="alert"
    >
      <FiAlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-danger">{title}</p>
        {message && <p className="mt-0.5 text-sm text-secondary">{message}</p>}
      </div>
    </div>
  );
}
