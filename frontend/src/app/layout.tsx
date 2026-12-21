import type { Metadata } from "next";
import { SessionProvider } from "next-auth/react";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import AuthGate from "@/components/AuthGate";

export const metadata: Metadata = {
  title: "SearchSvc Admin",
  description: "Web crawler and search engine admin dashboard",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="h-full">
      <body className="h-full antialiased overflow-hidden">
        <SessionProvider>
          <AppProvider>
            <AuthGate>{children}</AuthGate>
          </AppProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
