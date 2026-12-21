"use client";

import { useState, useMemo, useCallback } from "react";
import { useApp } from "@/context/AppContext";
import { API_BASE_URL, SEARCH_ENDPOINT_BASE_URL } from "@/lib/config";
import { api, extractApiErrorMessage } from "@/lib/api";
import type { ExtractedDocument } from "@/types";
import PageHeader from "@/components/PageHeader";
import PageContainer from "@/components/PageContainer";
import RequestInspector from "@/components/RequestInspector";
import ApiResponseViewer from "@/components/ApiResponseViewer";
import { Badge } from "@/components/ui/badge";

export default function PlaygroundPage() {
  const { account, sites } = useApp();

  const [inputQuery, setInputQuery] = useState("");
  const [selectedSiteId, setSelectedSiteId] = useState("all");
  const [activeTab, setActiveTab] = useState<"cards" | "json" | "headers">("cards");
  const [copiedCurl, setCopiedCurl] = useState(false);

  const [results, setResults] = useState<ExtractedDocument[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [responseStatus, setResponseStatus] = useState<number | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const endpointQueryString = useMemo(() => {
    const params = new URLSearchParams();
    if (inputQuery.trim()) params.set("q", inputQuery.trim());
    if (selectedSiteId !== "all") params.set("siteId", selectedSiteId);
    return params.toString() ? `?${params.toString()}` : "";
  }, [inputQuery, selectedSiteId]);

  const fullEndpointUrl = `${SEARCH_ENDPOINT_BASE_URL}${endpointQueryString}`;

  const endpointHost = useMemo(() => {
    try {
      return new URL(API_BASE_URL).host;
    } catch {
      return "localhost:3001";
    }
  }, []);

  const rawHttpRequestString = useMemo(() => {
    return `GET /search${endpointQueryString} HTTP/1.1\nHost: ${endpointHost}\nAuthorization: ${account.apiKey}\nAccept: application/json\nUser-Agent: SearchServiceClient/1.0`;
  }, [endpointQueryString, endpointHost, account.apiKey]);

  const handleRunSearch = useCallback(async () => {
    const trimmed = inputQuery.trim();
    if (!trimmed) {
      setSearchError('Ingresá al menos una palabra clave en el parámetro "q".');
      return;
    }
    if (!account.apiKey) {
      setSearchError("No hay una API Key cargada para la cuenta actual.");
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    setHasSearched(true);

    try {
      const { data, error, response } = await api.GET("/search", {
        params: {
          query: {
            q: trimmed,
            ...(selectedSiteId !== "all" ? { siteId: selectedSiteId } : {}),
          },
          header: {
            authorization: account.apiKey,
          },
        },
      });

      setResponseStatus(response.status);

      if (error || !data) {
        setResults([]);
        setSearchError(
          extractApiErrorMessage(error, `Error HTTP ${response.status} al consultar /search`),
        );
        return;
      }

      setResults(
        data.map((doc) => ({
          id: doc._id,
          siteId: doc.siteId,
          snapshotId: doc.snapshotId,
          name: doc.name,
          url: doc.url,
          description: doc.description,
          content: doc.content,
          crawledAt: doc.crawledAt,
          httpStatus: doc.httpStatus,
        })),
      );
    } catch (err) {
      setResponseStatus(null);
      setResults([]);
      setSearchError(
        extractApiErrorMessage(err, "No se pudo conectar con GET /search"),
      );
    } finally {
      setIsSearching(false);
    }
  }, [inputQuery, selectedSiteId, account.apiKey]);

  const handleCopyCurl = async () => {
    const curl = `curl -X GET "${fullEndpointUrl}" \\\n  -H "Authorization: ${account.apiKey}" \\\n  -H "Accept: application/json"`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(curl);
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 2000);
    }
  };

  return (
    <PageContainer maxWidth="6xl">
      <PageHeader
        breadcrumb="SEARCHSVC / API PLAYGROUND"
        title={
          <div className="flex items-center gap-3 flex-wrap">
            <span>Playground del Endpoint de Búsqueda</span>
            <Badge variant="outline" className="font-mono bg-emerald-100 text-emerald-800 border-emerald-200">
              GET /search?q=...
            </Badge>
          </div>
        }
        subtitle={
          <p className="text-xs text-slate-500 max-w-2xl">
            Ejecutá consultas reales contra <code className="font-mono">GET /search</code> usando tu API Key y el índice <code className="font-mono">$text</code> de MongoDB sobre el último snapshot de cada sitio.
          </p>
        }
      />

      <RequestInspector
        sites={sites}
        selectedSiteId={selectedSiteId}
        onSiteChange={setSelectedSiteId}
        query={inputQuery}
        onQueryChange={setInputQuery}
        onRunSearch={() => void handleRunSearch()}
        fullEndpointUrl={fullEndpointUrl}
        baseUrl={`${SEARCH_ENDPOINT_BASE_URL}?q=`}
        apiKey={account.apiKey}
        onCopyCurl={handleCopyCurl}
        copiedCurl={copiedCurl}
      />

      {searchError && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {searchError}
        </div>
      )}

      <ApiResponseViewer
        documents={results}
        sites={sites}
        rawHttpRequestString={rawHttpRequestString}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        httpStatus={responseStatus}
        isSearching={isSearching}
        hasSearched={hasSearched}
      />
    </PageContainer>
  );
}
