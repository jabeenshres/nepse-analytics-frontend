import Link from "next/link";
import { FiArrowLeft, FiMail, FiShield, FiUser } from "react-icons/fi";

import { requireAuth } from "@/app/lib/auth";
import { FEATURES } from "@/app/config/features";

export const metadata = {
  title: "Profile - Share Nepal",
};

export default async function ProfilePage() {
  const me = await requireAuth();

  const featureLabels = new Map();
  for (const item of FEATURES) {
    if (!featureLabels.has(item.key)) {
      featureLabels.set(item.key, item.label);
    }
  }
  const features = [...(me.features || [])].sort();

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Profile</h1>
        <Link href="/" className="btn-secondary flex items-center gap-2 text-sm">
          <FiArrowLeft className="w-4 h-4" />
          Dashboard
        </Link>
      </div>

      <div className="card p-5 flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-[var(--color-accent)] flex items-center justify-center text-white text-xl font-bold shrink-0">
          {(me.username || "?").charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="text-lg font-semibold truncate">{me.username}</p>
          <p className="text-sm text-[var(--foreground-muted)] truncate">
            {me.email || "No email on file"}
          </p>
        </div>
        <span className="ml-auto badge-gain capitalize">{me.role}</span>
      </div>

      <div className="card p-5">
        <h2 className="text-base font-semibold mb-3">Account</h2>
        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2">
            <FiUser className="w-4 h-4 text-[var(--foreground-muted)]" />
            <span className="text-[var(--foreground-muted)]">Username</span>
            <span className="ml-auto font-medium">{me.username}</span>
          </div>
          <div className="flex items-center gap-2">
            <FiMail className="w-4 h-4 text-[var(--foreground-muted)]" />
            <span className="text-[var(--foreground-muted)]">Email</span>
            <span className="ml-auto font-medium truncate">
              {me.email || "—"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <FiShield className="w-4 h-4 text-[var(--foreground-muted)]" />
            <span className="text-[var(--foreground-muted)]">Role</span>
            <span className="ml-auto font-medium capitalize">{me.role}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[var(--foreground-muted)]">User ID</span>
            <span className="ml-auto font-medium number-mono">{me.id}</span>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="text-base font-semibold mb-3">Access</h2>
        <div className="flex flex-wrap gap-2">
          {features.map((key) => (
            <span
              key={key}
              className="px-2.5 py-1 rounded-lg text-xs bg-[var(--background-tertiary)] text-[var(--foreground-secondary)]"
            >
              {featureLabels.get(key) || key}
            </span>
          ))}
          {features.length === 0 && (
            <p className="text-sm text-[var(--foreground-muted)]">
              No features are assigned to this role.
            </p>
          )}
        </div>
        <p className="mt-3 text-xs text-[var(--foreground-muted)]">
          Access is managed by an administrator in the role matrix.
        </p>
      </div>
    </div>
  );
}
