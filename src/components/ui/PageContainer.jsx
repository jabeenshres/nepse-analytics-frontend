/**
 * Shared page frame: one max width, one horizontal rhythm, one vertical rhythm.
 * Auth screens are excluded by AppShell and manage their own centered layout.
 */
export default function PageContainer({ children, className = "" }) {
  return (
    <div
      className={`w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pb-6 pt-16 sm:py-6 ${className}`}
    >
      {children}
    </div>
  );
}
