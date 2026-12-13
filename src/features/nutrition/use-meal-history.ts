import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { listMeals } from "./meals-api";
import type { SavedAnalysis } from "./types";
import { toSavedAnalysis } from "./use-saved-analyses";

/** Máximo que admite el servidor por petición. */
export const HISTORY_PAGE_SIZE = 100;

const messageOf = (reason: unknown): string =>
  reason instanceof Error ? reason.message : "No se pudo cargar el historial.";

/**
 * Historial completo, por páginas de la más reciente a la más antigua.
 * Se recarga desde el principio cada vez que la pantalla recibe el foco.
 */
export function useMealHistory() {
  const [meals, setMeals] = useState<SavedAnalysis[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Descarta respuestas de una carga que ya fue sustituida por otra.
  const generation = useRef(0);

  const loadFirstPage = useCallback(async () => {
    const current = ++generation.current;
    try {
      const page = await listMeals(HISTORY_PAGE_SIZE);
      if (current !== generation.current) return;
      setMeals(page.map(toSavedAnalysis));
      setHasMore(page.length === HISTORY_PAGE_SIZE);
      setError(null);
    } catch (reason: unknown) {
      if (current === generation.current) setError(messageOf(reason));
    } finally {
      if (current === generation.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadFirstPage();
      return () => {
        generation.current++;
      };
    }, [loadFirstPage]),
  );

  const refresh = useCallback(() => {
    setIsRefreshing(true);
    void loadFirstPage();
  }, [loadFirstPage]);

  const loadMore = useCallback(async () => {
    const oldest = meals[meals.length - 1];
    if (!oldest || !hasMore || isLoadingMore) return;
    const current = generation.current;
    setIsLoadingMore(true);
    try {
      const page = await listMeals(HISTORY_PAGE_SIZE, oldest.createdAt);
      if (current !== generation.current) return;
      setMeals((previous) => [...previous, ...page.map(toSavedAnalysis)]);
      setHasMore(page.length === HISTORY_PAGE_SIZE);
      setError(null);
    } catch (reason: unknown) {
      if (current === generation.current) setError(messageOf(reason));
    } finally {
      setIsLoadingMore(false);
    }
  }, [hasMore, isLoadingMore, meals]);

  return {
    meals,
    hasMore,
    isLoading,
    isRefreshing,
    isLoadingMore,
    error,
    refresh,
    loadMore,
  };
}
