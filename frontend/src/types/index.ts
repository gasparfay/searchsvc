import type { ApiAccount, ApiSite } from "@/lib/api";

export type Account = ApiAccount;

export interface Site extends ApiSite {
  docsCount: number;
  lastRunDate?: string;
  lastRunStatus?: "ok" | "error";
}

export interface CrawlSnapshot {
  id: string;
  siteId: string;
  fecha: string;
  docs: number;
  estado: "ok" | "parcial" | "corriendo" | "error";
  duracion: string;
  pagesVisited: number;
}

export interface ExtractedDocument {
  id: string;
  siteId: string;
  snapshotId: string;
  name: string;
  url: string;
  description: string;
  content: string;
  crawledAt: string;
  httpStatus?: number;
}

export interface CrawlJob {
  id: string;
  siteId: string;
  sitio: string;
  inicio: string;
  duracion: string;
  paginas: number;
  docs: number;
  errores: number;
  estado: "completado" | "corriendo" | "error";
}
