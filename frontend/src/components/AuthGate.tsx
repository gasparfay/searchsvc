"use client";

import React from "react";
import { signIn, useSession } from "next-auth/react";
import Sidebar from "@/components/Sidebar";
import { Button } from "@/components/ui/button";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { status } = useSession();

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
    <div className="flex h-screen w-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-hidden h-full">{children}</main>
    </div>
  );
}
