"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import type { Site, CrawlSnapshot, ExtractedDocument, CrawlJob, Account } from "@/types";
import {
  api,
  extractApiErrorMessage,
  type ApiDocument,
  type ApiSite,
  type ApiSnapshot,
  type ApiUpdateAccount,
} from "@/lib/api";

export interface CreateSiteInput {
  name: string;
  url: string;
  maxDepth: number;
  frequency: string;
  extractorSnippet: string;
  pageResolverSnippet?: string;
}

interface AppContextType {
  sites: Site[];
  account: Account;
  snapshots: CrawlSnapshot[];
  documents: ExtractedDocument[];
  jobs: CrawlJob[];
  isLoading: boolean;
  crawlingSiteIds: string[];
  apiError: string | null;
  addSite: (data: CreateSiteInput) => Promise<Site>;
  updateSite: (id: string, data: Partial<CreateSiteInput>) => Promise<Site>;
  deleteSite: (id: string) => Promise<void>;
  triggerCrawl: (siteId: string) => Promise<void>;
  updateAccount: (data: ApiUpdateAccount) => Promise<Account>;
  regenerateApiKey: () => Promise<Account>;
  refreshData: () => Promise<void>;
}

const EMPTY_ACCOUNT: Account = {
  _id: "",
  name: "",
  email: "",
  apiKey: "",
};

function formatIsoDate(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function formatDuration(startedAt: string, finishedAt?: string): string {
  if (!finishedAt) return "En curso";
  const start = new Date(startedAt).getTime();
  const end = new Date(finishedAt).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return "—";
  const totalSeconds = Math.max(1, Math.round((end - start) / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

function mapApiSnapshotToCrawlSnapshot(snap: ApiSnapshot): CrawlSnapshot {
  return {
    id: snap._id,
    siteId: snap.siteId,
    fecha: formatIsoDate(snap.startedAt),
    docs: snap.documentsCount,
    estado:
      snap.status === "completed"
        ? "ok"
        : snap.status === "running"
          ? "corriendo"
          : snap.status === "partial"
            ? "parcial"
            : "error",
    duracion: formatDuration(snap.startedAt, snap.finishedAt),
    pagesVisited: snap.pagesVisited,
  };
}

function mapApiSnapshotToCrawlJob(
  snap: ApiSnapshot,
  siteNameById: Map<string, string>,
): CrawlJob {
  return {
    id: snap._id,
    siteId: snap.siteId,
    sitio: siteNameById.get(snap.siteId) ?? "Sitio eliminado",
    inicio: formatIsoDate(snap.startedAt),
    duracion: formatDuration(snap.startedAt, snap.finishedAt),
    paginas: snap.pagesVisited,
    docs: snap.documentsCount,
    errores: snap.errorsCount,
    estado:
      snap.status === "running"
        ? "corriendo"
        : snap.status === "failed"
          ? "error"
          : "completado",
  };
}

function mapApiDocumentToExtractedDocument(doc: ApiDocument): ExtractedDocument {
  return {
    id: doc._id,
    siteId: doc.siteId,
    snapshotId: doc.snapshotId,
    name: doc.name,
    url: doc.url,
    description: doc.description,
    content: doc.content,
    crawledAt: formatIsoDate(doc.crawledAt),
    httpStatus: doc.httpStatus,
  };
}

function mapApiSiteToSite(
  site: ApiSite,
  snapshotsForSite: ApiSnapshot[] = [],
): Site {
  const latest =
    (site.lastSnapshotId
      ? snapshotsForSite.find((s) => s._id === site.lastSnapshotId)
      : undefined) ?? snapshotsForSite[0];

  return {
    ...site,
    docsCount: latest?.documentsCount ?? 0,
    lastRunDate: latest ? formatIsoDate(latest.startedAt) : undefined,
    lastRunStatus: latest
      ? latest.status === "failed"
        ? "error"
        : "ok"
      : undefined,
  };
}

interface SessionUserHints {
  name?: string | null;
  email?: string | null;
  auth0Id?: string;
}

async function fetchActiveAccountData(userHints?: SessionUserHints): Promise<{
  account: Account;
  sites: Site[];
  snapshots: CrawlSnapshot[];
  jobs: CrawlJob[];
  documents: ExtractedDocument[];
}> {
  const { data: accounts, error: accountsError } = await api.GET("/accounts");
  if (accountsError || !accounts) {
    throw new Error(
      extractApiErrorMessage(
        accountsError,
        "No se pudo conectar con la API de cuentas",
      ),
    );
  }

  const normalizedEmail = userHints?.email?.trim().toLowerCase();

  let activeAccount =
    (userHints?.auth0Id
      ? accounts.find((acc) => acc.auth0Id === userHints.auth0Id)
      : undefined) ??
    (normalizedEmail
      ? accounts.find((acc) => acc.email.toLowerCase() === normalizedEmail)
      : undefined);

  if (activeAccount && userHints?.auth0Id && !activeAccount.auth0Id) {
    const { data: linked } = await api.PATCH("/accounts/{id}", {
      params: { path: { id: activeAccount._id } },
      body: { auth0Id: userHints.auth0Id },
    });
    if (linked) {
      activeAccount = linked;
    }
  }

  if (!activeAccount) {
    const email = normalizedEmail || "user@searchsvc.local";
    const name = userHints?.name?.trim() || email.split("@")[0] || "Usuario";
    const { data: createdAccount, error: createError } = await api.POST(
      "/accounts",
      {
        body: {
          name,
          email,
          ...(userHints?.auth0Id ? { auth0Id: userHints.auth0Id } : {}),
        },
      },
    );
    if (createError || !createdAccount) {
      throw new Error(
        extractApiErrorMessage(
          createError,
          "No se pudo inicializar la cuenta para el usuario autenticado",
        ),
      );
    }
    activeAccount = createdAccount;
  }

  const [sitesRes, snapshotsRes, documentsRes] = await Promise.all([
    api.GET("/sites", {
      params: { query: { accountId: activeAccount._id } },
    }),
    api.GET("/snapshots", {
      params: { query: { accountId: activeAccount._id } },
    }),
    api.GET("/documents", {
      params: { query: { accountId: activeAccount._id } },
    }),
  ]);

  if (sitesRes.error || !sitesRes.data) {
    throw new Error(
      extractApiErrorMessage(
        sitesRes.error,
        "No se pudieron cargar los sitios registrados",
      ),
    );
  }

  const rawSnapshots = snapshotsRes.data ?? [];
  const rawDocuments = documentsRes.data ?? [];

  const siteNameById = new Map(sitesRes.data.map((s) => [s._id, s.name]));
  const snapshotsBySite = new Map<string, ApiSnapshot[]>();
  for (const snap of rawSnapshots) {
    const list = snapshotsBySite.get(snap.siteId) ?? [];
    list.push(snap);
    snapshotsBySite.set(snap.siteId, list);
  }

  return {
    account: activeAccount,
    sites: sitesRes.data.map((s) =>
      mapApiSiteToSite(s, snapshotsBySite.get(s._id) ?? []),
    ),
    snapshots: rawSnapshots.map(mapApiSnapshotToCrawlSnapshot),
    jobs: rawSnapshots.map((s) => mapApiSnapshotToCrawlJob(s, siteNameById)),
    documents: rawDocuments.map(mapApiDocumentToExtractedDocument),
  };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const [sites, setSites] = useState<Site[]>([]);
  const [account, setAccount] = useState<Account>(EMPTY_ACCOUNT);
  const [snapshots, setSnapshots] = useState<CrawlSnapshot[]>([]);
  const [documents, setDocuments] = useState<ExtractedDocument[]>([]);
  const [jobs, setJobs] = useState<CrawlJob[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [startingSiteIds, setStartingSiteIds] = useState<string[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);

  const runningSiteIds = Array.from(
    new Set([
      ...startingSiteIds,
      ...jobs.filter((j) => j.estado === "corriendo").map((j) => j.siteId),
    ]),
  );

  const sessionEmail = session?.user?.email;
  const sessionName = session?.user?.name;
  const sessionAuth0Id = session?.auth0Id;

  const silentRefresh = useCallback(async () => {
    if (status !== "authenticated") return;
    try {
      const result = await fetchActiveAccountData({
        name: sessionName,
        email: sessionEmail,
        auth0Id: sessionAuth0Id,
      });
      setAccount(result.account);
      setSites(result.sites);
      setSnapshots(result.snapshots);
      setJobs(result.jobs);
      setDocuments(result.documents);
      setApiError(null);
    } catch {
      // Keep current state on background poll errors
    }
  }, [status, sessionName, sessionEmail, sessionAuth0Id]);

  const refreshData = useCallback(async () => {
    if (status !== "authenticated") return;
    setIsLoading(true);
    setApiError(null);

    try {
      const result = await fetchActiveAccountData({
        name: sessionName,
        email: sessionEmail,
        auth0Id: sessionAuth0Id,
      });
      setAccount(result.account);
      setSites(result.sites);
      setSnapshots(result.snapshots);
      setJobs(result.jobs);
      setDocuments(result.documents);
    } catch (err) {
      setApiError(
        extractApiErrorMessage(
          err,
          "No se pudo conectar con el backend. Verificá que el servidor esté activo.",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [status, sessionName, sessionEmail, sessionAuth0Id]);

  const hasRunningJobs = jobs.some((j) => j.estado === "corriendo");
  useEffect(() => {
    if (status !== "authenticated" || !hasRunningJobs) return;
    const intervalId = window.setInterval(() => {
      void silentRefresh();
    }, 3000);
    return () => window.clearInterval(intervalId);
  }, [status, hasRunningJobs, silentRefresh]);

  useEffect(() => {
    if (status !== "authenticated") {
      return;
    }

    let cancelled = false;

    fetchActiveAccountData({
      name: sessionName,
      email: sessionEmail,
      auth0Id: sessionAuth0Id,
    })
      .then((result) => {
        if (cancelled) return;
        setAccount(result.account);
        setSites(result.sites);
        setSnapshots(result.snapshots);
        setJobs(result.jobs);
        setDocuments(result.documents);
        setApiError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setApiError(
          extractApiErrorMessage(
            err,
            "No se pudo conectar con el backend. Verificá que el servidor esté activo.",
          ),
        );
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [status, sessionName, sessionEmail, sessionAuth0Id]);

  async function addSite(data: CreateSiteInput): Promise<Site> {
    if (!account._id) {
      throw new Error("No hay una cuenta activa cargada desde el servidor.");
    }

    const cleanUrl = data.url.replace(/\/+$/, "");
    const { data: created, error } = await api.POST("/sites", {
      body: {
        accountId: account._id,
        name: data.name,
        url: cleanUrl,
        maxDepth: data.maxDepth,
        frequency: data.frequency,
        extractorSnippet: data.extractorSnippet,
        ...(data.pageResolverSnippet
          ? { pageResolverSnippet: data.pageResolverSnippet }
          : {}),
      },
    });

    if (error || !created) {
      throw new Error(extractApiErrorMessage(error, "No se pudo registrar el sitio"));
    }

    const mapped = mapApiSiteToSite(created);
    setSites((prev) => [mapped, ...prev]);
    return mapped;
  }

  async function updateSite(
    id: string,
    data: Partial<CreateSiteInput>,
  ): Promise<Site> {
    const payload = {
      ...data,
      ...(data.url ? { url: data.url.replace(/\/+$/, "") } : {}),
    };

    const { data: updated, error } = await api.PATCH("/sites/{id}", {
      params: { path: { id } },
      body: payload,
    });

    if (error || !updated) {
      throw new Error(
        extractApiErrorMessage(error, "No se pudo actualizar la configuración del sitio"),
      );
    }

    let mergedSite: Site = mapApiSiteToSite(updated);
    setSites((prev) =>
      prev.map((existing) => {
        if (existing._id !== id) return existing;
        mergedSite = {
          ...existing,
          ...updated,
        };
        return mergedSite;
      }),
    );

    if (data.name) {
      setJobs((prev) =>
        prev.map((j) => (j.siteId === id ? { ...j, sitio: data.name! } : j)),
      );
    }

    return mergedSite;
  }

  async function deleteSite(id: string): Promise<void> {
    const { error } = await api.DELETE("/sites/{id}", {
      params: { path: { id } },
    });

    if (error) {
      throw new Error(extractApiErrorMessage(error, "No se pudo eliminar el sitio"));
    }

    setSites((prev) => prev.filter((s) => s._id !== id));
    setSnapshots((prev) => prev.filter((snap) => snap.siteId !== id));
    setDocuments((prev) => prev.filter((doc) => doc.siteId !== id));
    setJobs((prev) => prev.filter((job) => job.siteId !== id));
  }

  async function triggerCrawl(siteId: string): Promise<void> {
    if (runningSiteIds.includes(siteId)) return;
    setStartingSiteIds((prev) => [...prev, siteId]);
    try {
      const { data: runningSnap, error } = await api.POST("/sites/{id}/crawl", {
        params: { path: { id: siteId } },
      });
      if (error || !runningSnap) {
        throw new Error(
          extractApiErrorMessage(error, "No se pudo iniciar el crawling del sitio"),
        );
      }

      const siteNameById = new Map(sites.map((s) => [s._id, s.name]));
      const mappedSnap = mapApiSnapshotToCrawlSnapshot(runningSnap);
      const mappedJob = mapApiSnapshotToCrawlJob(runningSnap, siteNameById);

      setSnapshots((prev) => [mappedSnap, ...prev.filter((s) => s.id !== mappedSnap.id)]);
      setJobs((prev) => [mappedJob, ...prev.filter((j) => j.id !== mappedJob.id)]);
    } finally {
      setStartingSiteIds((prev) => prev.filter((id) => id !== siteId));
    }
  }

  async function updateAccount(data: ApiUpdateAccount): Promise<Account> {
    if (!account._id) {
      throw new Error("No hay una cuenta activa cargada desde el servidor.");
    }

    const { data: updated, error } = await api.PATCH("/accounts/{id}", {
      params: { path: { id: account._id } },
      body: data,
    });

    if (error || !updated) {
      throw new Error(
        extractApiErrorMessage(error, "No se pudieron guardar los datos de la cuenta"),
      );
    }

    setAccount(updated);
    return updated;
  }

  async function regenerateApiKey(): Promise<Account> {
    if (!account._id) {
      throw new Error("No hay una cuenta activa cargada desde el servidor.");
    }

    const { data: updated, error } = await api.POST(
      "/accounts/{id}/regenerate-api-key",
      {
        params: { path: { id: account._id } },
      },
    );

    if (error || !updated) {
      throw new Error(
        extractApiErrorMessage(error, "No se pudo regenerar el API Key"),
      );
    }

    setAccount(updated);
    return updated;
  }

  return (
    <AppContext.Provider
      value={{
        sites,
        account,
        snapshots,
        documents,
        jobs,
        isLoading,
        crawlingSiteIds: runningSiteIds,
        apiError,
        addSite,
        updateSite,
        deleteSite,
        triggerCrawl,
        updateAccount,
        regenerateApiKey,
        refreshData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
