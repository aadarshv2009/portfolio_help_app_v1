"use client";

import { useThemePreference } from "@/lib/clientStore";
import { SunIcon, MoonIcon } from "./icons";

export default function ThemeToggle() {
  const { theme, setTheme } = useThemePreference();
  const isLight = theme === "light";

  return (
    <button
      onClick={() => setTheme(isLight ? "dark" : "light")}
      aria-label="Toggle theme"
      className="flex h-8 w-8 items-center justify-center rounded-md transition-colors"
      style={{ color: "var(--text-secondary)" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {isLight ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
    </button>
  );
}
