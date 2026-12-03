import GlobalSearch from "./GlobalSearch";
import MarketStatusPill from "./MarketStatusPill";
import NotificationsMenu from "./NotificationsMenu";
import ThemeToggle from "./ThemeToggle";
import Link from "next/link";
import { SettingsIcon } from "./icons";

export default function Topbar() {
  return (
    <header
      className="flex h-14 shrink-0 items-center gap-4 px-4"
      style={{ background: "var(--bg-canvas)", borderBottom: "1px solid var(--border-hairline)" }}
    >
      <GlobalSearch />
      <div className="flex-1" />
      <MarketStatusPill />
      <NotificationsMenu />
      <ThemeToggle />
      <Link
        href="/settings"
        className="flex h-8 w-8 items-center justify-center rounded-md"
        style={{ color: "var(--text-secondary)" }}
        aria-label="Settings"
      >
        <SettingsIcon className="h-4 w-4" />
      </Link>
    </header>
  );
}
