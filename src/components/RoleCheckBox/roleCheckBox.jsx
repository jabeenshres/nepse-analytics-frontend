"use client";

import React, { useState } from "react";

export default function RoleCheckBox({ role, id }) {
  const [checked, setChecked] = useState(role === "manager");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const inputId = `role-${id}`;

  const handleChange = async () => {
    const previous = checked;
    setError("");
    try {
      setSaving(true);
      const newRole = checked ? "user" : "manager";

      const response = await fetch("/api/admin/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, role: newRole }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Could not update role.");
      }

      setChecked(!checked);
    } catch (err) {
      // The checkbox is controlled, but keep the explicit revert so a future
      // optimistic update cannot leave the UI out of sync with the server.
      setChecked(previous);
      setError(err.message || "Could not update role.");
    } finally {
      setSaving(false);
    }
  };

  if (role === "admin") {
    return (
      <span className="inline-flex items-center rounded-md bg-[var(--color-accent)]/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
        Admin
      </span>
    );
  }

  return (
    <div className="space-y-1">
      <label
        htmlFor={inputId}
        className={`inline-flex cursor-pointer items-center gap-2 text-sm ${
          saving ? "opacity-60" : ""
        }`}
      >
        <input
          type="checkbox"
          name={inputId}
          id={inputId}
          checked={checked}
          onChange={handleChange}
          disabled={saving}
          className="peer sr-only"
        />
        <span className="relative h-5 w-9 rounded-full border border-[var(--border-color)] bg-[var(--background-tertiary)] transition-colors peer-checked:border-transparent peer-checked:bg-[var(--color-accent)] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-accent)]">
          <span
            className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
              checked ? "translate-x-4" : "translate-x-0.5"
            }`}
          />
        </span>
        <span className="font-medium text-secondary">
          {saving ? "Saving…" : checked ? "Manager" : "User"}
        </span>
      </label>
      {error && (
        <p className="text-xs text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
