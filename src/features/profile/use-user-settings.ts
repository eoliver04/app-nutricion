import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import {
  DEFAULT_SETTINGS,
  fetchSettings,
  saveSettings,
  type UserSettings,
} from "./settings";

/**
 * Perfil del usuario leído del servidor cada vez que la pantalla recibe el
 * foco. Hasta la primera respuesta se usan los valores por defecto; si una
 * recarga falla se conserva lo último que se leyó.
 */
export function useUserSettings() {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      fetchSettings()
        .then((loaded) => {
          if (!active) return;
          setSettings(loaded);
          setError(null);
        })
        .catch((reason: unknown) => {
          if (!active) return;
          setError(
            reason instanceof Error
              ? reason.message
              : "No se pudo cargar tu perfil.",
          );
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
      return () => {
        active = false;
      };
    }, []),
  );

  /** Guarda en el servidor; si falla lanza el error y no cambia nada. */
  const update = useCallback(async (next: UserSettings) => {
    const saved = await saveSettings(next);
    setSettings(saved);
    setError(null);
    return saved;
  }, []);

  return { settings, isLoading, error, update };
}
