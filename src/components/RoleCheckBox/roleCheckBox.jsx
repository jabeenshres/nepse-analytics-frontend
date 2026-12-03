"use client";

import React, { useState } from "react";
import axios from "axios";
import { BASE_URL } from "@/app/config/constraints";
import { users_endpoint } from "@/app/config/endpoint";
import { getCookies } from "@/app/utils/setCookies";

export default function RoleCheckBox({ role, id }) {
  const [checked, setChecked] = useState(role === "manager");
  const [saving, setSaving] = useState(false);
  const inputId = `role-${id}`;

  const handleChange = async () => {
    try {
      setSaving(true);
      const newRole = checked ? "user" : "manager";

      await axios.put(
        `${BASE_URL}${users_endpoint}`,
        { id, role: newRole },
        {
          headers: {
            Authorization: `Bearer ${JSON.parse(await getCookies("token")).access}`,
          },
        }
      );

      setChecked(!checked);
    } catch (error) {
      console.error("Failed to update role:", error);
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
  );
}
