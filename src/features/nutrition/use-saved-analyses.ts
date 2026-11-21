import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import { listMeals, type MealRecord } from "./meals-api";
import type { SavedAnalysis } from "./types";

/** Comida del servidor en la forma que pintan las pantallas. */
export function toSavedAnalysis(meal: MealRecord): SavedAnalysis {
  return {
    id: meal.mealId,
    mealId: meal.mealId,
    createdAt: meal.eatenAt,
    analysis: meal.analysis,
  };
}

async function loadMeals(): Promise<SavedAnalysis[]> {
  return (await listMeals()).map(toSavedAnalysis);
}

/**
 * Comidas guardadas en el servidor. Se recargan cada vez que la pantalla
 * recibe el foco; si la recarga falla se conserva lo último que se cargó.
 */
export function useSavedAnalyses() {
  const [analyses, setAnalyses] = useState<SavedAnalysis[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cambia cada vez que la app vuelve a primer plano, para recargar también
  // entonces (p. ej. al abrirla a la mañana siguiente sin cambiar de pestaña).
  const [foregroundTick, setForegroundTick] = useState(0);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") setForegroundTick((tick) => tick + 1);
    });
    return () => subscription.remove();
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadMeals()
        .then((list) => {
          if (!active) return;
          setAnalyses(list);
          setError(null);
        })
        .catch((reason: unknown) => {
          if (!active) return;
          setError(
            reason instanceof Error
              ? reason.message
              : "No se pudo cargar el historial.",
          );
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
      return () => {
        active = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- recarga al volver a primer plano
    }, [foregroundTick]),
  );

  return { analyses, isLoading, error };
}
