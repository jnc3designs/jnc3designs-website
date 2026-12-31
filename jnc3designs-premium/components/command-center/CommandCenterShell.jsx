"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import OwnerSignOut from "../OwnerSignOut";

const navigation = [
  { group: "Workspace", items: [
    { label: "Overview", href: "/admin", symbol: "▦" },
    { label: "Daily priorities", href: "/admin/priorities", symbol: "!" },
    { label: "Print farm & production", href: "/admin/production", symbol: "▣" },
    { label: "Production schedule", href: "/admin/schedule", symbol: "▥" },
    { label: "Business calendar", href: "/admin/calendar", symbol: "▦" },
    { label: "Printer maintenance", href: "/admin/maintenance", symbol: "⚒" },
  ] },
  { group: "Business", items: [
    { label: "Quotes", href: "/admin/quotes", symbol: "▧" },
    { label: "Customer orders", href: "/admin/orders", symbol: "▤" },
    { label: "Customers", href: "/admin/customers", symbol: "◎" },
    { label: "Filament inventory", href: "/admin/inventory", symbol: "◉" },
    { label: "Finances", href: "/admin/finances", symbol: "$" },
  ] },
  { group: "Development", items: [
    { label: "Release review", href: "/admin/release", symbol: "✓" },
    { label: "JNC Forge", href: "/admin/forge", symbol: "⚒" },
  ] },
];

const notices = {
  "/admin/production": "Printer readings are read-only. The production queue comes from your saved orders; it does not control printers.",
  "/admin/forge": "Development workspace — engineering examples are not operational business tools.",
};

export default function CommandCenterShell({ children, writesEnabled=true, environment="Development" }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event) => { if (event.key === "Escape") setMenuOpen(false); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);
  const overview = ["/admin", "/admin/customers", "/admin/quotes", "/admin/orders", "/admin/inventory", "/admin/schedule", "/admin/finances", "/admin/calendar", "/admin/maintenance", "/admin/priorities", "/admin/release"].includes(pathname);
  const active = navigation.flatMap(({ items }) => items).find(({ href }) => href === pathname);
  return (
    <div className="cc-shell">
      <a className="cc-skip" href="#cc-content">Skip to content</a>
      <aside className={"cc-sidebar" + (menuOpen ? " cc-open" : "")}>
        <Link className="cc-brand" href="/admin" onClick={() => setMenuOpen(false)}>
          <Image src="/jnc3-logo.png" width={1280} height={757} alt="JNC3Designs" priority />
          <span>COMMAND CENTER</span>
        </Link>
        <div className="cc-workspace">
          <span className="cc-workspace-avatar" aria-hidden="true">J</span>
          <div><strong>JNC3Designs</strong><small>Midland, Texas · {environment}</small></div>
        </div>
        <nav id="cc-nav" aria-label="Command Center navigation">
          {navigation.map(({ group, items }) => (
            <div className="cc-nav-group" key={group}>
              <p>{group}</p>
              {items.map(({ label, href, symbol }) => (
                <Link key={href} href={href} className={"cc-nav-link" + (pathname === href ? " cc-active" : "")}
                  aria-current={pathname === href ? "page" : undefined} onClick={() => setMenuOpen(false)}>
                  <span aria-hidden="true">{symbol}</span>{label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="cc-side-footer"><span className="cc-dot cc-dot-amber" /><div><strong>Operational rollout</strong><small>Forge #140</small></div></div>
      </aside>
      {menuOpen && <button type="button" className="cc-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <div className="cc-main">
        <header className="cc-top">
          <button type="button" className="cc-menu" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} aria-controls="cc-nav" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
          <div className="cc-breadcrumb">JNC OS <span aria-hidden="true">/</span> <strong>{active?.label || "Workspace"}</strong><small className="cc-mobile-environment">{environment}{environment==="Production"?(writesEnabled?" · Edits enabled":" · Locked"):" · Test workspace"}</small></div>
          <div className="cc-account"><span className="cc-release">{environment==="Production"?(writesEnabled?"Production · Edits enabled":"Production · Locked"):environment+" · Test workspace"}</span><UserButton /><OwnerSignOut /></div>
        </header>
        <div id="cc-content" className={overview ? "cc-content" : "cc-content cc-legacy"}>
          {!writesEnabled&&<div className="cc-notice" role="status">Production verification mode · business edits locked. Read records and verify configuration before operational activation.</div>}
          {notices[pathname] && <div className="cc-notice" role="note">{notices[pathname]}</div>}
          {children}
        </div>
        <footer className="cc-footer">JNC3 Command Center · JNC OS · Build Once. Improve Forever.</footer>
      </div>
    </div>
  );
}
