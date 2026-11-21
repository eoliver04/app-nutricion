import { SESSION_EXPIRED_MESSAGE, signOut } from "@/features/auth/auth-api";

import {
  ApiError,
  getAuthHeaders,
  getBaseUrl,
  parseAnalysisResponse,
} from "./api";

const TIMEOUT_MS = 20_000;

export type ApiResponse = { status: number; text: string };

/**
 * Petición JSON autenticada al backend. Devuelve estado y cuerpo sin
 * interpretar; ante un 401 cierra la sesión, igual que el análisis.
 */
export async function apiRequest(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
): Promise<ApiResponse> {
  const url = `${getBaseUrl()}${path}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method,
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(await getAuthHeaders()),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await response.text();
    if (response.status === 401) {
      await signOut();
      throw new ApiError(SESSION_EXPIRED_MESSAGE, 401);
    }
    return { status: response.status, text };
  } catch (error: unknown) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      error instanceof Error && error.name === "AbortError"
        ? "El servidor ha tardado demasiado. Inténtalo de nuevo."
        : "No se pudo conectar con el servidor. Comprueba tu conexión.",
    );
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Cuerpo JSON de una respuesta correcta. Si el estado no es 2xx lanza
 * ApiError con el mensaje que envía el servidor.
 */
export function parseJsonResponse({ status, text }: ApiResponse): unknown {
  parseAnalysisResponse(text, status);
  return JSON.parse(text) as unknown;
}
