import createClient, { type Middleware } from "openapi-fetch";
import { getSession } from "next-auth/react";
import type { components, paths } from "./api-types";
import { API_BASE_URL } from "@/lib/config";

export type ApiAccount = components["schemas"]["AccountResponseDto"];
export type ApiSite = components["schemas"]["SiteResponseDto"];
export type ApiSnapshot = components["schemas"]["SnapshotResponseDto"];
export type ApiDocument = components["schemas"]["DocumentResponseDto"];
export type ApiCreateAccount = components["schemas"]["CreateAccountDto"];
export type ApiUpdateAccount = components["schemas"]["UpdateAccountDto"];
export type ApiCreateSite = components["schemas"]["CreateSiteDto"];
export type ApiUpdateSite = components["schemas"]["UpdateSiteDto"];
export type ApiCreateSnapshot = components["schemas"]["CreateSnapshotDto"];
export type ApiUpdateSnapshot = components["schemas"]["UpdateSnapshotDto"];
export type ApiCreateDocument = components["schemas"]["CreateDocumentDto"];
export type ApiHealth = components["schemas"]["HealthResponseDto"];

export const api = createClient<paths>({
  baseUrl: API_BASE_URL,
});

// Adds the Auth0 access token to every API call unless an explicit Authorization header (e.g. API Key) was provided.
const withAuth: Middleware = {
  async onRequest({ request }) {
    if (!request.headers.has("Authorization")) {
      const session = await getSession();
      if (session?.accessToken) {
        request.headers.set("Authorization", `Bearer ${session.accessToken}`);
      }
    }
    return request;
  },
};

api.use(withAuth);

interface NestErrorBody {
  message?: string | string[];
  error?: string;
  statusCode?: number;
}

export function extractApiErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object") {
    const nestError = error as NestErrorBody;
    if (Array.isArray(nestError.message) && nestError.message.length > 0) {
      return nestError.message.join(". ");
    }
    if (typeof nestError.message === "string" && nestError.message.trim()) {
      return nestError.message;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
