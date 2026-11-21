import { applyGrams, formatGrams, parseGrams, scaleFood } from "../edit";
import type { NutritionAnalysis, NutritionFood } from "../types";

const chicken: NutritionFood = {
  name: "Pollo",
  usdaMatch: "Chicken, breast, cooked",
  fdcId: 171505,
  grams: 100,
  calories: 150,
  protein: 27,
  carbohydrates: 0,
  fat: 5,
  confidence: 0.9,
};

const rice: NutritionFood = {
  name: "Arroz",
  usdaMatch: "Rice, white, cooked",
  fdcId: 20444,
  grams: 120,
  calories: 156,
  protein: 3.6,
  carbohydrates: 33.6,
  fat: 1.2,
};

const analysis: NutritionAnalysis = {
  foods: [chicken, rice],
  totals: { calories: 306, protein: 30.6, carbohydrates: 33.6, fat: 6.2 },
};

describe("parseGrams", () => {
  it.each([
    ["150", 150],
    [" 150 ", 150],
    ["120,5", 120.5],
    ["120.26", 120.3],
    ["0", 0],
    ["12.", 12],
    ["2000", 2000],
  ])("acepta %p", (text, expected) => {
    expect(parseGrams(text)).toBe(expected);
  });

  it.each(["", "  ", "abc", "-5", "1e3", "2001", "1.2.3", ",5"])(
    "rechaza %p",
    (text) => {
      expect(parseGrams(text)).toBeNull();
    },
  );
});

describe("formatGrams", () => {
  it("muestra como mucho un decimal y sin ceros sobrantes", () => {
    expect(formatGrams(150)).toBe("150");
    expect(formatGrams(120.26)).toBe("120.3");
  });
});

describe("scaleFood", () => {
  it("reescala calorías y macros en proporción a los gramos", () => {
    expect(scaleFood(chicken, 200)).toMatchObject({
      grams: 200,
      calories: 300,
      protein: 54,
      carbohydrates: 0,
      fat: 10,
      confidence: 0.9,
    });
  });

  it("deja los nutrientes a cero si el alimento no tenía gramos", () => {
    expect(scaleFood({ ...chicken, grams: 0 }, 50)).toMatchObject({
      grams: 50,
      calories: 0,
      protein: 0,
    });
  });
});

describe("applyGrams", () => {
  it("recalcula alimentos y totales con los gramos escritos", () => {
    const result = applyGrams(analysis, ["200", "60"]);

    expect(result.foods[0].calories).toBe(300);
    expect(result.foods[1]).toMatchObject({ grams: 60, calories: 78 });
    expect(result.totals).toEqual({
      calories: 378,
      protein: 55.8,
      carbohydrates: 16.8,
      fat: 10.6,
    });
  });

  it("conserva el alimento original si el texto no es válido o falta", () => {
    const result = applyGrams(analysis, ["abc"]);

    expect(result.foods).toEqual([chicken, rice]);
    expect(result.totals.calories).toBe(306);
  });

  it("con 0 gramos el alimento deja de sumar", () => {
    expect(applyGrams(analysis, ["0", "120"]).totals.calories).toBe(156);
  });
});
