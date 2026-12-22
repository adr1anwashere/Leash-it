"use client";

import React, { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "./Icons";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const saved = window.localStorage.getItem("leash-it-theme");
    const initial: "light" | "dark" =
      saved === "dark" || saved === "light" ? saved : "light";
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
  }, []);

  function applyTheme(next: "light" | "dark") {
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem("leash-it-theme", next);
  }

  return (
    <div
      className="flex items-center p-0.5 rounded-lg"
      style={{
        backgroundColor: "var(--well)",
        border: "1px solid var(--border)",
      }}
      role="group"
      aria-label="Color theme"
    >
      <button
        type="button"
        onClick={() => applyTheme("light")}
        aria-label="Light mode"
        className="px-2 py-1 rounded text-xs font-medium flex items-center gap-1 cursor-pointer transition"
        style={
          theme === "light"
            ? {
                backgroundColor: "var(--surface)",
                color: "var(--ink)",
                boxShadow: "0 1px 2px rgba(0,0,0,0.08)",
              }
            : { backgroundColor: "transparent", color: "var(--ink-3)" }
        }
      >
        <SunIcon />
        <span className={compact ? "hidden sm:inline" : ""}>Light</span>
      </button>
      <button
        type="button"
        onClick={() => applyTheme("dark")}
        aria-label="Dark mode"
        className="px-2 py-1 rounded text-xs font-medium flex items-center gap-1 cursor-pointer transition"
        style={
          theme === "dark"
            ? {
                backgroundColor: "var(--surface)",
                color: "var(--ink)",
                boxShadow: "0 1px 2px rgba(0,0,0,0.16)",
              }
            : { backgroundColor: "transparent", color: "var(--ink-3)" }
        }
      >
        <MoonIcon />
        <span className={compact ? "hidden sm:inline" : ""}>Dark</span>
      </button>
    </div>
  );
}
