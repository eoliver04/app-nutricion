import { apiRequest, parseJsonResponse } from "@/features/nutrition/http";

/**
 * Perfil del usuario: nombre y objetivos diarios. Vive en la tabla `profiles`
 * del servidor; la app no guarda copia en el dispositivo.
 */
export type UserSettings = {
  name: string;
  dailyCalorieGoal: number;
  proteinGoal: number;
  carbsGoal: number;
  fatGoal: number;
};

export const DEFAULT_SETTINGS: UserSettings = {
  name: "",
  dailyCalorieGoal: 2000,
  proteinGoal: 100,
  carbsGoal: 250,
  fatGoal: 65,
};

const positiveOr = (value: unknown, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.round(value)
    : fallback;

export function normalizeSettings(raw: unknown): UserSettings {
  const source =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  return {
    name: typeof source.name === "string" ? source.name.trim().slice(0, 40) : "",
    dailyCalorieGoal: positiveOr(
      source.dailyCalorieGoal,
      DEFAULT_SETTINGS.dailyCalorieGoal,
    ),
    proteinGoal: positiveOr(source.proteinGoal, DEFAULT_SETTINGS.proteinGoal),
    carbsGoal: positiveOr(source.carbsGoal, DEFAULT_SETTINGS.carbsGoal),
    fatGoal: positiveOr(source.fatGoal, DEFAULT_SETTINGS.fatGoal),
  };
}

/** Lee el perfil del servidor (`GET /profiles/me`). */
export async function fetchSettings(): Promise<UserSettings> {
  return normalizeSettings(
    parseJsonResponse(await apiRequest("GET", "/profiles/me")),
  );
}

/** Guarda el perfil en el servidor (`PATCH /profiles/me`) y devuelve lo guardado. */
export async function saveSettings(
  settings: UserSettings,
): Promise<UserSettings> {
  return normalizeSettings(
    parseJsonResponse(
      await apiRequest("PATCH", "/profiles/me", normalizeSettings(settings)),
    ),
  );
}
