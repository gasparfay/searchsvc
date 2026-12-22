"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useApp } from "@/context/AppContext";

import { IconSites, IconMonitor, IconPlayground, IconConfig } from "@/components/icons";

const NAV = [
  { href: "/sites",      label: "Mis Sitios",     Icon: IconSites      },
  { href: "/monitor",    label: "Monitoreo",      Icon: IconMonitor    },
  { href: "/playground", label: "Playground API", Icon: IconPlayground },
  { href: "/config",     label: "Configuración",  Icon: IconConfig     },
] as const;

interface SidebarProps {
  onNavigate?: () => void;
}

export default function Sidebar({ onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { account, isLoading, apiError } = useApp();

  const displayName = account.name || session?.user?.name || "Usuario";
  const displayEmail = account.email || session?.user?.email || "";

  const initials = displayName
    ? displayName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : "--";

  return (
    <aside className="flex flex-col h-full shrink-0" style={{
      width: 270,
      background: "#0e1525",
      borderRight: "1px solid #162032",
    }}>
      {/* Logo */}
      <div className="px-6 pt-7 pb-6" style={{ borderBottom: "1px solid #1e2d42" }}>
        <div className="flex items-center justify-between mb-4">
          <Link href="/sites" onClick={onNavigate} className="flex items-center gap-3 group">
            <div className="w-9 h-9 flex items-center justify-center shrink-0" style={{
              background: "#3ddc84",
              clipPath: "polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)",
            }}>
              <svg width="16" height="16" viewBox="0 0 12 12" fill="none">
                <circle cx="5" cy="5" r="3.2" stroke="#0e1525" strokeWidth="1.6"/>
                <line x1="7.5" y1="7.5" x2="10.5" y2="10.5" stroke="#0e1525" strokeWidth="1.6" strokeLinecap="round"/>
              </svg>
            </div>
            <span className="text-base font-bold tracking-wider" style={{ color: "#e2e8f4" }}>SEARCHSVC</span>
          </Link>
          {onNavigate && (
            <button
              type="button"
              aria-label="Cerrar menú"
              onClick={onNavigate}
              className="lg:hidden p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800"
            >
              ✕
            </button>
          )}
        </div>
        <div
          className="text-xs flex items-center gap-1.5"
          style={{
            color: apiError ? "#f87171" : isLoading ? "#fbbf24" : "#3ddc84",
            letterSpacing: "0.06em",
          }}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              apiError
                ? "bg-red-400"
                : isLoading
                  ? "bg-amber-400 animate-pulse"
                  : "bg-emerald-400"
            }`}
          />
          {apiError ? "API SIN CONEXIÓN" : isLoading ? "CONECTANDO API..." : "API CONECTADA"}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 pt-4 flex flex-col gap-1 overflow-y-auto">
        {NAV.map(({ href, label, Icon }) => {
          const isActive =
            href === "/sites"
              ? pathname === "/" || pathname.startsWith("/sites")
              : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              className="flex items-center gap-3.5 px-4 py-3 rounded text-sm text-left w-full transition-all"
              style={{
                background:    isActive ? "rgba(61,220,132,0.12)" : "transparent",
                color:         isActive ? "#3ddc84" : "#5a7a9a",
                borderLeft:    isActive ? "3px solid #3ddc84" : "3px solid transparent",
                letterSpacing: "0.03em",
                fontWeight:    isActive ? 600 : 400,
              }}
              onMouseEnter={(e) => { if (!isActive) { e.currentTarget.style.color = "#a0bcd8"; e.currentTarget.style.background = "rgba(255,255,255,0.04)"; } }}
              onMouseLeave={(e) => { if (!isActive) { e.currentTarget.style.color = "#5a7a9a"; e.currentTarget.style.background = "transparent"; } }}
            >
              <span style={{ width: 20, height: 20, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon />
              </span>
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User profile card -> links to /config */}
      <div className="px-3 py-3" style={{ borderTop: "1px solid #1e2d42" }}>
        <Link
          href="/config"
          onClick={onNavigate}
          className="flex items-center gap-3 p-2 rounded-lg transition-all group hover:bg-slate-800/60"
          title="Ver y configurar cuenta"
          style={{
            background: pathname === "/config" ? "rgba(61,220,132,0.08)" : "transparent",
          }}
        >
          <div className="w-9 h-9 rounded flex items-center justify-center text-xs font-bold shrink-0 transition-transform group-hover:scale-105"
            style={{ background: "rgba(61,220,132,0.15)", color: "#3ddc84", border: "1px solid rgba(61,220,132,0.25)" }}>
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium truncate group-hover:text-emerald-400 transition-colors" style={{ color: "#c8d8ec" }}>{displayName}</div>
            <div className="text-xs truncate" style={{ color: "#5a7a9a" }}>{displayEmail}</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => void signOut()}
          className="mt-2 w-full rounded-md border border-slate-700/80 px-3 py-1.5 text-xs font-medium text-slate-400 transition-colors hover:border-slate-500 hover:bg-slate-800/70 hover:text-slate-200 cursor-pointer"
        >
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
