"use client";

import { useState } from "react";
import { useApp } from "@/context/AppContext";
import PageHeader from "@/components/PageHeader";
import PageContainer from "@/components/PageContainer";
import ApiKeyCard from "@/components/ApiKeyCard";
import AccountProfileCard from "@/components/AccountProfileCard";
import ConfirmModal from "@/components/ConfirmModal";

export default function ConfigPage() {
  const { account, apiError, updateAccount, regenerateApiKey } = useApp();
  const [showRegenerateConfirm, setShowRegenerateConfirm] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleRegenerar() {
    try {
      setActionError(null);
      await regenerateApiKey();
      setShowRegenerateConfirm(false);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "No se pudo regenerar el API Key."
      );
      setShowRegenerateConfirm(false);
    }
  }

  return (
    <PageContainer maxWidth="3xl">
      <PageHeader
        breadcrumb="CONFIGURACIÓN / CUENTA"
        title="Configuración de Cuenta"
      />

      {(apiError || actionError) && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {apiError || actionError}
        </div>
      )}

      {/* Panel 1: API Key Centralizada */}
      <ApiKeyCard
        apiKey={account.apiKey}
        onRegenerate={() => setShowRegenerateConfirm(true)}
      />

      {/* Modal de confirmación para regenerar API Key */}
      <ConfirmModal
        isOpen={showRegenerateConfirm}
        title="¿Regenerar API Key?"
        description="Se generará un nuevo UUID aleatorio. La clave anterior quedará inmediatamente invalidada y cualquier integración externa dejará de autenticar hasta que se actualice."
        confirmLabel="Sí, Regenerar Llave"
        cancelLabel="Cancelar"
        confirmVariant="default"
        onConfirm={handleRegenerar}
        onCancel={() => setShowRegenerateConfirm(false)}
      />

      {/* Panel 2: Perfil de Usuario */}
      <AccountProfileCard
        account={account}
        onSave={(name) => updateAccount({ name })}
      />
    </PageContainer>
  );
}
