import { ApiError, parseAnalysisResponse } from "./api";
import { apiRequest as request, parseJsonResponse } from "./http";
import type { NutritionAnalysis, NutritionFood } from "./types";

/** Comida guardada en el servidor, con los nutrientes que él calculó. */
export type SavedMeal = {
  mealId: string;
  analysis: NutritionAnalysis;
};

/**
 * Guarda la comida en el historial del servidor (`POST /meals`).
 * Solo se envían alimento y gramos: los nutrientes los recalcula el servidor.
 * Los alimentos con 0 gramos se descartan (el usuario los ha quitado).
 * `source` es "manual" cuando la comida se apuntó sin foto.
 */
export async function saveMeal(
  foods: NutritionFood[],
  eatenAt: string,
  source: "photo" | "manual" = "photo",
): Promise<SavedMeal> {
  const items = foods
    .filter((food) => food.grams > 0)
    .map((food) => ({
      fdcId: food.fdcId,
      grams: food.grams,
      name: food.name,
      ...(food.confidence === undefined ? {} : { confidence: food.confidence }),
    }));
  if (items.length === 0) {
    throw new ApiError("No hay ningún alimento con gramos para guardar.");
  }

  const { status, text } = await request("POST", "/meals", {
    source,
    eatenAt,
    items,
  });
  let analysis: NutritionAnalysis;
  try {
    // Lanza ApiError con el mensaje del servidor si el estado no es 2xx.
    analysis = parseAnalysisResponse(text, status);
  } catch (error: unknown) {
    if (error instanceof ApiError && /^Unknown fdcId/.test(error.message)) {
      throw new ApiError(
        "Alguno de los alimentos ya no está en el catálogo. Vuelve a analizar la foto para poder guardarla.",
        error.status,
      );
    }
    throw error;
  }
  const mealId = (JSON.parse(text) as { id?: unknown }).id;
  if (typeof mealId !== "string" || mealId === "") {
    throw new ApiError("La respuesta del servidor no tiene el formato esperado.");
  }
  return { mealId, analysis };
}

/** Comida del historial tal y como la devuelve el servidor. */
export type MealRecord = {
  mealId: string;
  /** Fecha ISO 8601 en la que se comió. */
  eatenAt: string;
  analysis: NutritionAnalysis;
};

function toMealRecord(raw: unknown): MealRecord | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { id, eatenAt } = raw as Record<string, unknown>;
  if (typeof id !== "string" || id === "") return null;
  if (typeof eatenAt !== "string" || Number.isNaN(Date.parse(eatenAt))) {
    return null;
  }
  // Reutiliza la normalización de alimentos y totales del análisis.
  const analysis = parseAnalysisResponse(JSON.stringify(raw), 200);
  return { mealId: id, eatenAt, analysis };
}

/**
 * Historial del usuario (`GET /meals`), de la comida más reciente a la más
 * antigua. Con `before` (fecha ISO) devuelve solo las anteriores a ese
 * momento: es la forma de pedir la página siguiente.
 */
export async function listMeals(
  limit: number = 50,
  before?: string,
): Promise<MealRecord[]> {
  const query = before
    ? `limit=${limit}&to=${encodeURIComponent(before)}`
    : `limit=${limit}`;
  const { status, text } = await request("GET", `/meals?${query}`);
  if (status >= 200 && status < 300) {
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
    if (!Array.isArray(data)) {
      throw new ApiError("La respuesta del servidor no tiene el formato esperado.");
    }
    return data
      .map(toMealRecord)
      .filter((meal): meal is MealRecord => meal !== null);
  }
  parseJsonResponse({ status, text });
  throw new ApiError(`El servidor respondió con error ${status}.`, status);
}

/** Una comida del historial (`GET /meals/:id`), o `null` si ya no existe. */
export async function getMeal(mealId: string): Promise<MealRecord | null> {
  const response = await request("GET", `/meals/${encodeURIComponent(mealId)}`);
  if (response.status === 404) return null;
  const meal = toMealRecord(parseJsonResponse(response));
  if (!meal) {
    throw new ApiError("La respuesta del servidor no tiene el formato esperado.");
  }
  return meal;
}

/** Borra la comida del servidor. Si ya no existía (404) se da por borrada. */
export async function deleteMeal(mealId: string): Promise<void> {
  const { status, text } = await request(
    "DELETE",
    `/meals/${encodeURIComponent(mealId)}`,
  );
  if (status === 204 || status === 404) return;
  parseAnalysisResponse(text, status);
  throw new ApiError(`El servidor respondió con error ${status}.`, status);
}
