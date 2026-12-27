import { supabase } from "@/features/auth/supabase";

import { ApiError } from "../api";
import { deleteMeal, getMeal, listMeals, saveMeal } from "../meals-api";
import type { NutritionFood } from "../types";

const food = (overrides: Partial<NutritionFood> = {}): NutritionFood => ({
  name: "Pollo",
  usdaMatch: "Chicken, breast, cooked",
  fdcId: 171505,
  grams: 200,
  calories: 300,
  protein: 54,
  carbohydrates: 0,
  fat: 10,
  confidence: 0.9,
  ...overrides,
});

describe("meals-api", () => {
  const originalFetch = globalThis.fetch;
  const fetchMock = jest.fn();
  const getSession = jest.mocked(supabase.auth.getSession);
  const supabaseSignOut = jest.mocked(supabase.auth.signOut);

  const respond = (status: number, body: unknown) =>
    fetchMock.mockResolvedValue({
      ok: status >= 200 && status < 300,
      status,
      text: async () => (body === undefined ? "" : JSON.stringify(body)),
    });

  const sentBody = (): Record<string, unknown> => {
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    return JSON.parse(String(init.body)) as Record<string, unknown>;
  };

  beforeAll(() => {
    process.env.EXPO_PUBLIC_API_URL = "http://localhost:3000";
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  beforeEach(() => {
    fetchMock.mockReset();
    supabaseSignOut.mockClear();
    getSession.mockResolvedValue({
      data: { session: { access_token: "token-abc" } },
      error: null,
    } as never);
  });

  describe("saveMeal", () => {
    const serverMeal = {
      id: "meal-1",
      foods: [food()],
      totals: { calories: 300, protein: 54, carbohydrates: 0, fat: 10 },
    };

    it("marca la comida como manual cuando no viene de una foto", async () => {
      respond(201, serverMeal);

      await saveMeal([food()], "2026-11-21T13:11:00.000Z", "manual");

      expect(sentBody().source).toBe("manual");
    });

    it("envía alimento y gramos (no los nutrientes) con el token", async () => {
      respond(201, serverMeal);

      await saveMeal(
        [food(), food({ name: "Sin match", fdcId: null, confidence: undefined })],
        "2026-11-21T13:11:00.000Z",
      );

      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:3000/meals",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            Authorization: "Bearer token-abc",
            "Content-Type": "application/json",
          }),
        }),
      );
      expect(sentBody()).toEqual({
        source: "photo",
        eatenAt: "2026-11-21T13:11:00.000Z",
        items: [
          { fdcId: 171505, grams: 200, name: "Pollo", confidence: 0.9 },
          { fdcId: null, grams: 200, name: "Sin match" },
        ],
      });
    });

    it("devuelve el id y el análisis calculado por el servidor", async () => {
      respond(201, serverMeal);

      const result = await saveMeal([food()], "2026-11-21T13:11:00.000Z");

      expect(result.mealId).toBe("meal-1");
      expect(result.analysis.totals.calories).toBe(300);
      expect(result.analysis.foods[0].name).toBe("Pollo");
    });

    it("descarta los alimentos con 0 gramos", async () => {
      respond(201, serverMeal);

      await saveMeal([food(), food({ name: "Quitado", grams: 0 })], "2026-11-21T13:11:00.000Z");

      expect(sentBody().items).toHaveLength(1);
    });

    it("no llama al servidor si no queda ningún alimento", async () => {
      await expect(
        saveMeal([food({ grams: 0 })], "2026-11-21T13:11:00.000Z"),
      ).rejects.toThrow("No hay ningún alimento");
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("muestra el mensaje del servidor en un 400", async () => {
      respond(400, { statusCode: 400, message: "items[0].grams must be a number" });

      await expect(saveMeal([food()], "2026-11-21T13:11:00.000Z")).rejects.toThrow(
        "items[0].grams must be a number",
      );
    });

    it("explica qué hacer si el alimento ya no está en el catálogo", async () => {
      respond(400, { statusCode: 400, message: "Unknown fdcId: 171505" });

      await expect(saveMeal([food()], "2026-11-21T13:11:00.000Z")).rejects.toThrow(
        /Vuelve a analizar la foto/,
      );
    });

    it("falla si la respuesta no trae id", async () => {
      respond(201, { foods: [], totals: {} });

      await expect(saveMeal([food()], "2026-11-21T13:11:00.000Z")).rejects.toThrow(
        ApiError,
      );
    });

    it("cierra sesión ante un 401", async () => {
      respond(401, { statusCode: 401, message: "Unauthorized" });

      await expect(saveMeal([food()], "2026-11-21T13:11:00.000Z")).rejects.toThrow(
        "Sesión caducada, vuelve a entrar",
      );
      expect(supabaseSignOut).toHaveBeenCalledTimes(1);
    });

    it("da un mensaje de conexión si la red falla", async () => {
      fetchMock.mockRejectedValue(new TypeError("Network request failed"));

      await expect(saveMeal([food()], "2026-11-21T13:11:00.000Z")).rejects.toThrow(
        "No se pudo conectar con el servidor",
      );
    });
  });

  describe("listMeals", () => {
    const meal = (id: string, eatenAt: string) => ({
      id,
      eatenAt,
      mealType: null,
      source: "photo",
      foods: [food()],
      totals: { calories: 300, protein: 54, carbohydrates: 0, fat: 10 },
    });

    it("pide el historial con el token y lo devuelve normalizado", async () => {
      respond(200, [
        meal("meal-2", "2026-11-21T13:00:00.000Z"),
        meal("meal-1", "2026-11-20T13:00:00.000Z"),
      ]);

      const result = await listMeals();

      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:3000/meals?limit=50",
        expect.objectContaining({
          method: "GET",
          headers: expect.objectContaining({ Authorization: "Bearer token-abc" }),
        }),
      );
      expect(result.map((item) => item.mealId)).toEqual(["meal-2", "meal-1"]);
      expect(result[0]).toMatchObject({
        eatenAt: "2026-11-21T13:00:00.000Z",
        analysis: { totals: { calories: 300 } },
      });
      expect(result[0].analysis.foods[0].name).toBe("Pollo");
    });

    it("pide la página anterior a una fecha con `before`", async () => {
      respond(200, []);

      await listMeals(100, "2026-11-20T13:00:00.000Z");

      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:3000/meals?limit=100&to=2026-11-20T13%3A00%3A00.000Z",
        expect.objectContaining({ method: "GET" }),
      );
    });

    it("ignora elementos sin id o sin fecha válida", async () => {
      respond(200, [
        meal("meal-1", "2026-11-20T13:00:00.000Z"),
        { ...meal("x", "2026-11-20T13:00:00.000Z"), id: 7 },
        meal("meal-3", "ayer"),
        null,
      ]);

      expect((await listMeals()).map((item) => item.mealId)).toEqual(["meal-1"]);
    });

    it("devuelve lista vacía si no hay comidas", async () => {
      respond(200, []);

      expect(await listMeals()).toEqual([]);
    });

    it("falla si la respuesta no es una lista", async () => {
      respond(200, { foods: [] });

      await expect(listMeals()).rejects.toThrow(ApiError);
    });

    it("muestra el mensaje del servidor si responde con error", async () => {
      respond(429, { statusCode: 429, message: "ThrottlerException: Too Many Requests" });

      await expect(listMeals()).rejects.toThrow("Too Many Requests");
    });

    it("cierra sesión ante un 401", async () => {
      respond(401, { statusCode: 401, message: "Unauthorized" });

      await expect(listMeals()).rejects.toThrow("Sesión caducada, vuelve a entrar");
      expect(supabaseSignOut).toHaveBeenCalledTimes(1);
    });
  });

  describe("getMeal", () => {
    it("devuelve la comida pedida", async () => {
      respond(200, {
        id: "meal-1",
        eatenAt: "2026-11-20T13:00:00.000Z",
        foods: [food()],
        totals: { calories: 300, protein: 54, carbohydrates: 0, fat: 10 },
      });

      const result = await getMeal("meal-1");

      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:3000/meals/meal-1",
        expect.objectContaining({ method: "GET" }),
      );
      expect(result).toMatchObject({
        mealId: "meal-1",
        analysis: { totals: { calories: 300 } },
      });
    });

    it("devuelve null si la comida ya no existe (404)", async () => {
      respond(404, { statusCode: 404, message: "Meal not found" });

      expect(await getMeal("meal-1")).toBeNull();
    });

    it("falla con otros errores del servidor", async () => {
      respond(500, { statusCode: 500, message: "meals.findMeal failed" });

      await expect(getMeal("meal-1")).rejects.toThrow("meals.findMeal failed");
    });
  });

  describe("deleteMeal", () => {
    it("llama a DELETE /meals/:id y resuelve con 204", async () => {
      respond(204, undefined);

      await expect(deleteMeal("meal-1")).resolves.toBeUndefined();
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:3000/meals/meal-1",
        expect.objectContaining({ method: "DELETE" }),
      );
    });

    it("da por borrada una comida que ya no existe (404)", async () => {
      respond(404, { statusCode: 404, message: "Meal not found" });

      await expect(deleteMeal("meal-1")).resolves.toBeUndefined();
    });

    it("falla con otros errores del servidor", async () => {
      respond(500, { statusCode: 500, message: "meals.deleteMeal failed" });

      await expect(deleteMeal("meal-1")).rejects.toThrow("meals.deleteMeal failed");
    });
  });
});
