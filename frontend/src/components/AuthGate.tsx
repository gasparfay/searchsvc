"use client";

import React, { useState } from "react";
import { signIn, useSession } from "next-auth/react";
import Sidebar from "@/components/Sidebar";
import { Button } from "@/components/ui/button";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (status === "loading") {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">Verificando sesión...</p>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0e1525] px-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-8 text-center shadow-2xl">
          <div className="mx-auto mb-5 flex items-center justify-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center"
              style={{
                background: "#3ddc84",
                clipPath:
                  "polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)",
              }}
            >
              <svg width="18" height="18" viewBox="0 0 12 12" fill="none">
                <circle cx="5" cy="5" r="3.2" stroke="#0e1525" strokeWidth="1.6" />
                <line
                  x1="7.5"
                  y1="7.5"
                  x2="10.5"
                  y2="10.5"
                  stroke="#0e1525"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <span className="text-xl font-bold tracking-wider text-slate-100">
              SEARCHSVC
            </span>
          </div>

          <h1 className="mb-2 text-lg font-semibold text-white">
            Acceso al Panel de Administración
          </h1>
          <p className="mb-6 text-sm text-slate-400">
            Iniciá sesión con Auth0 (o Google ID) para gestionar tus sitios,
            snapshots y API Key de búsqueda.
          </p>

          <Button
            size="lg"
            className="w-full"
            onClick={() => void signIn("auth0")}
          >
            Iniciar sesión con Auth0
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row h-screen w-screen overflow-hidden">
      {/* Mobile top bar */}
      <header
        className="flex lg:hidden items-center justify-between px-4 py-3 shrink-0"
        style={{
          background: "#0e1525",
          borderBottom: "1px solid #1e2d42",
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-7 h-7 flex items-center justify-center shrink-0"
            style={{
              background: "#3ddc84",
              clipPath:
                "polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)",
            }}
          >
            <svg width="13" height="13" viewBox="0 0 12 12" fill="none">
              <circle cx="5" cy="5" r="3.2" stroke="#0e1525" strokeWidth="1.6" />
              <line
                x1="7.5"
                y1="7.5"
                x2="10.5"
                y2="10.5"
                stroke="#0e1525"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <span className="text-sm font-bold tracking-wider text-slate-100">
            SEARCHSVC
          </span>
        </div>

        <button
          type="button"
          aria-label="Abrir menú de navegación"
          onClick={() => setMobileMenuOpen(true)}
          className="p-2 rounded-md text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
      </header>

      {/* Desktop persistent sidebar */}
      <div className="hidden lg:flex h-full shrink-0">
        <Sidebar />
      </div>

      {/* Mobile slide-over drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex h-full">
            <Sidebar onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      <main className="flex-1 min-w-0 overflow-hidden h-full">{children}</main>
    </div>
  );
}
