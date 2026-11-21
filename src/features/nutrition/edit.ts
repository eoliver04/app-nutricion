import type { NutritionAnalysis, NutritionFood } from "./types";

/** Mismo tope que aplica el servidor. */
export const MAX_GRAMS = 2000;

const round1 = (value: number): number => Math.round(value * 10) / 10;

/** Texto inicial del campo de gramos de un alimento. */
export function formatGrams(grams: number): string {
  return String(round1(grams));
}

/**
 * Interpreta lo que el usuario escribe en el campo de gramos (admite coma
 * decimal). Devuelve `null` si no es un número válido entre 0 y MAX_GRAMS.
 */
export function parseGrams(text: string): number | null {
  const normalized = text.trim().replace(",", ".");
  if (!/^\d+(\.\d*)?$/.test(normalized)) return null;
  const grams = Number(normalized);
  if (!Number.isFinite(grams) || grams > MAX_GRAMS) return null;
  return round1(grams);
}

/** Reescala calorías y macros de un alimento a otros gramos. */
export function scaleFood(food: NutritionFood, grams: number): NutritionFood {
  // Sin gramos de partida no hay proporción que aplicar.
  const ratio = food.grams > 0 ? grams / food.grams : 0;
  return {
    ...food,
    grams,
    calories: round1(food.calories * ratio),
    protein: round1(food.protein * ratio),
    carbohydrates: round1(food.carbohydrates * ratio),
    fat: round1(food.fat * ratio),
  };
}

/**
 * Vista previa del análisis con los gramos editados (un texto por alimento).
 * Los textos no válidos conservan los gramos originales. El cálculo definitivo
 * lo hace el servidor al guardar; esto es solo para pintar mientras se edita.
 */
export function applyGrams(
  analysis: NutritionAnalysis,
  gramsTexts: string[],
): NutritionAnalysis {
  const foods = analysis.foods.map((food, index) => {
    const grams = parseGrams(gramsTexts[index] ?? "");
    return grams === null ? food : scaleFood(food, grams);
  });
  const sum = (key: "calories" | "protein" | "carbohydrates" | "fat") =>
    foods.reduce((total, food) => total + food[key], 0);
  return {
    foods,
    totals: {
      calories: Math.round(sum("calories")),
      protein: round1(sum("protein")),
      carbohydrates: round1(sum("carbohydrates")),
      fat: round1(sum("fat")),
    },
  };
}
