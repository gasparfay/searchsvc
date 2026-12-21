"use client";

import { useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import PageContainer from "@/components/PageContainer";
import PageHeader from "@/components/PageHeader";
import SitesStats from "@/components/SitesStats";
import { Button } from "@/components/ui/button";
import SiteTable from "@/components/SiteTable";
import ConfirmModal from "@/components/ConfirmModal";
import { IconTrash } from "@/components/icons";

export default function SitesPage() {
  const { sites, jobs, isLoading, apiError, deleteSite, refreshData } = useApp();
  const [siteToDelete, setSiteToDelete] = useState<{ id: string; name: string } | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <PageContainer>
      {/* Page Header Component */}
      <PageHeader
        breadcrumb="MIS SITIOS / RESUMEN"
        title="Sitios Registrados"
        action={
          <Link href="/sites/new">
            <Button size="lg">+ Registrar Nuevo Sitio</Button>
          </Link>
        }
      />

      {/* API Error Banner */}
      {(apiError || deleteError) && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-4">
          <span>{apiError || deleteError}</span>
          {apiError && (
            <Button variant="outline" size="sm" onClick={() => void refreshData()}>
              Reintentar
            </Button>
          )}
        </div>
      )}

      {/* Stats Widgets */}
      <SitesStats sites={sites} jobs={jobs} />

      {/* Sites Table */}
      {isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Cargando sitios desde la API...
        </div>
      ) : (
        <SiteTable
          sites={sites}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onRequestDelete={setSiteToDelete}
        />
      )}

      {/* Delete confirmation modal */}
      <ConfirmModal
        isOpen={Boolean(siteToDelete)}
        title="¿Eliminar sitio definitivamente?"
        icon={
          <div className="w-9 h-9 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
            <IconTrash />
          </div>
        }
        description={
          <span>
            Se eliminará el sitio <strong className="text-slate-900 font-semibold">{siteToDelete?.name}</strong> y todos sus snapshots y documentos extraídos asociados de forma irreversible.
          </span>
        }
        confirmLabel="Sí, Eliminar Sitio"
        cancelLabel="Cancelar"
        confirmVariant="destructive"
        onConfirm={async () => {
          if (siteToDelete) {
            try {
              setDeleteError(null);
              await deleteSite(siteToDelete.id);
              setSiteToDelete(null);
            } catch (err) {
              setDeleteError(
                err instanceof Error ? err.message : "No se pudo eliminar el sitio."
              );
              setSiteToDelete(null);
            }
          }
        }}
        onCancel={() => setSiteToDelete(null)}
      />
    </PageContainer>
  );
}
