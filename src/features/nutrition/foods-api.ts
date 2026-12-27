import { ApiError, parseAnalysisResponse } from "./api";
import { apiRequest as request, parseJsonResponse } from "./http";
import type { NutritionFood } from "./types";

/** Mismos límites que valida el servidor en `POST /foods/resolve`. */
export const MAX_FOOD_NAME_LENGTH = 60;
/** Letras mínimas para pedir sugerencias. */
export const MIN_SUGGEST_LENGTH = 2;

const FORMAT_ERROR = "La respuesta del servidor no tiene el formato esperado.";

/**
 * Busca un alimento escrito a mano (`POST /foods/resolve`) y devuelve sus
 * nutrientes para esos gramos, con la misma forma que los de una foto.
 */
export async function resolveFood(
  name: string,
  grams: number,
): Promise<NutritionFood> {
  const response = await request("POST", "/foods/resolve", {
    name: name.trim(),
    grams,
  });
  if (response.status === 404) {
    throw new ApiError(
      "No hemos encontrado ese alimento. Prueba con otro nombre.",
      404,
    );
  }
  if (response.status === 422) {
    throw new ApiError("Eso no parece un alimento. Revisa el nombre.", 422);
  }
  if (response.status === 429) {
    throw new ApiError(
      "Has añadido muchos alimentos seguidos. Espera un minuto.",
      429,
    );
  }
  if (response.status >= 500) {
    throw new ApiError(
      "No se pudo buscar el alimento ahora mismo. Inténtalo de nuevo en unos segundos.",
      response.status,
    );
  }
  // Lanza ApiError con el mensaje del servidor si el estado no es 2xx.
  const data = parseJsonResponse(response);
  // Reutiliza la normalización de alimentos del análisis.
  const { foods } = parseAnalysisResponse(
    JSON.stringify({ foods: [data], totals: {} }),
    200,
  );
  const food = foods[0];
  if (!food || food.fdcId === null) throw new ApiError(FORMAT_ERROR);
  // Lo ha escrito el usuario: no cuenta para la confianza del reconocimiento.
  return { ...food, confidence: undefined };
}

/**
 * Nombres de alimentos que el usuario ya ha guardado y contienen el texto
 * (`GET /foods/suggestions`). Es una ayuda al escribir: si falla, lista vacía.
 */
export async function suggestFoods(text: string): Promise<string[]> {
  const query = text.trim();
  if (query.length < MIN_SUGGEST_LENGTH) return [];
  try {
    const response = await request(
      "GET",
      `/foods/suggestions?q=${encodeURIComponent(query)}`,
    );
    if (response.status < 200 || response.status >= 300) return [];
    const data = JSON.parse(response.text) as unknown;
    return Array.isArray(data)
      ? data.filter((item): item is string => typeof item === "string")
      : [];
  } catch (error: unknown) {
    // Una sesión caducada sí debe llegar a la pantalla.
    if (error instanceof ApiError && error.status === 401) throw error;
    return [];
  }
}
