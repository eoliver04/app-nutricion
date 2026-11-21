import { supabase } from "@/features/auth/supabase";

import {
  DEFAULT_SETTINGS,
  fetchSettings,
  normalizeSettings,
  saveSettings,
} from "../settings";

describe("normalizeSettings", () => {
  it("devuelve los valores por defecto ante datos inválidos", () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ dailyCalorieGoal: -5, name: 42 })).toEqual(
      DEFAULT_SETTINGS,
    );
  });

  it("recorta el nombre y redondea los objetivos", () => {
    const result = normalizeSettings({
      name: "  Ana  ",
      dailyCalorieGoal: 1800.6,
      proteinGoal: 120,
      carbsGoal: 200,
      fatGoal: 60,
    });
    expect(result).toEqual({
      name: "Ana",
      dailyCalorieGoal: 1801,
      proteinGoal: 120,
      carbsGoal: 200,
      fatGoal: 60,
    });
  });
});

describe("perfil en el servidor", () => {
  const originalFetch = globalThis.fetch;
  const fetchMock = jest.fn();
  const profile = {
    name: "Ana",
    dailyCalorieGoal: 1800,
    proteinGoal: 120,
    carbsGoal: 200,
    fatGoal: 60,
    timezone: "Europe/Madrid",
  };
  const settings = {
    name: "Ana",
    dailyCalorieGoal: 1800,
    proteinGoal: 120,
    carbsGoal: 200,
    fatGoal: 60,
  };

  const respond = (status: number, body: unknown) =>
    fetchMock.mockResolvedValue({
      ok: status >= 200 && status < 300,
      status,
      text: async () => JSON.stringify(body),
    });

  beforeAll(() => {
    process.env.EXPO_PUBLIC_API_URL = "http://localhost:3000";
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  beforeEach(() => {
    fetchMock.mockReset();
    jest.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: "token-abc" } },
      error: null,
    } as never);
  });

  it("fetchSettings lee el perfil con el token", async () => {
    respond(200, profile);

    expect(await fetchSettings()).toEqual(settings);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3000/profiles/me",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({ Authorization: "Bearer token-abc" }),
      }),
    );
  });

  it("fetchSettings falla con el mensaje del servidor", async () => {
    respond(404, { statusCode: 404, message: "Profile not found" });

    await expect(fetchSettings()).rejects.toThrow("Profile not found");
  });

  it("saveSettings envía los objetivos por PATCH y devuelve lo guardado", async () => {
    respond(200, { ...profile, dailyCalorieGoal: 2200 });

    const saved = await saveSettings({ ...settings, dailyCalorieGoal: 2200.4 });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:3000/profiles/me");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(String(init.body))).toEqual({
      ...settings,
      dailyCalorieGoal: 2200,
    });
    expect(saved.dailyCalorieGoal).toBe(2200);
  });

  it("saveSettings falla si el servidor rechaza los datos", async () => {
    respond(400, { statusCode: 400, message: "name must be at most 40 characters" });

    await expect(saveSettings(settings)).rejects.toThrow(
      "name must be at most 40 characters",
    );
  });
});
