import { supabase } from "@/features/auth/supabase";

import { resolveFood, suggestFoods } from "../foods-api";

describe("foods-api", () => {
  const originalFetch = globalThis.fetch;
  const fetchMock = jest.fn();
  const getSession = jest.mocked(supabase.auth.getSession);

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
    getSession.mockResolvedValue({
      data: { session: { access_token: "token-abc" } },
      error: null,
    } as never);
  });

  describe("resolveFood", () => {
    const banana = {
      name: "Plátano",
      usdaMatch: "Bananas, raw",
      usdaQuery: "banana raw",
      fdcId: 173944,
      grams: 150,
      calories: 133.5,
      protein: 1.7,
      carbohydrates: 34.2,
      fat: 0.5,
      confidence: 1,
    };

    it("envía nombre y gramos y devuelve el alimento sin confianza", async () => {
      respond(200, banana);

      const food = await resolveFood("  plátano ", 150);

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("http://localhost:3000/foods/resolve");
      expect(init.method).toBe("POST");
      expect(JSON.parse(String(init.body))).toEqual({
        name: "plátano",
        grams: 150,
      });
      expect(food).toEqual({
        name: "Plátano",
        usdaMatch: "Bananas, raw",
        fdcId: 173944,
        grams: 150,
        calories: 133.5,
        protein: 1.7,
        carbohydrates: 34.2,
        fat: 0.5,
        confidence: undefined,
      });
    });

    it.each([
      [404, "No hemos encontrado ese alimento. Prueba con otro nombre."],
      [422, "Eso no parece un alimento. Revisa el nombre."],
      [429, "Has añadido muchos alimentos seguidos. Espera un minuto."],
      [
        503,
        "No se pudo buscar el alimento ahora mismo. Inténtalo de nuevo en unos segundos.",
      ],
    ])("explica el error %i en español", async (status, message) => {
      respond(status, { message: "Food not found" });

      await expect(resolveFood("cosa", 100)).rejects.toThrow(message);
    });

    it("rechaza una respuesta sin alimento de la USDA", async () => {
      respond(200, { ...banana, fdcId: null, usdaMatch: null });

      await expect(resolveFood("plátano", 100)).rejects.toThrow(
        "La respuesta del servidor no tiene el formato esperado.",
      );
    });
  });

  describe("suggestFoods", () => {
    it("no llama al servidor con menos de 2 letras", async () => {
      expect(await suggestFoods(" a ")).toEqual([]);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("devuelve los nombres que envía el servidor", async () => {
      respond(200, ["Avena", "Leche de avena", 7]);

      expect(await suggestFoods("ave")).toEqual(["Avena", "Leche de avena"]);
      expect(fetchMock.mock.calls[0][0]).toBe(
        "http://localhost:3000/foods/suggestions?q=ave",
      );
    });

    it("devuelve lista vacía si el servidor falla", async () => {
      respond(500, { message: "boom" });
      expect(await suggestFoods("ave")).toEqual([]);

      fetchMock.mockRejectedValue(new Error("sin red"));
      expect(await suggestFoods("ave")).toEqual([]);
    });
  });
});
