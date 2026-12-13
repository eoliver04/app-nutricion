import {
  analysesForDay,
  averageConfidence,
  confidenceLabel,
  formatDayHeading,
  formatDayLabel,
  formatRelativeTime,
  formatTime,
  greetingForHour,
  groupByDay,
  mealLabelForHour,
  percentOf,
  sumTotals,
} from "../summary";
import type { SavedAnalysis } from "../types";

const saved = (createdAt: string, calories: number): SavedAnalysis => ({
  id: createdAt,
  createdAt,
  analysis: {
    foods: [],
    totals: { calories, protein: 10.25, carbohydrates: 20.5, fat: 5.05 },
  },
});

describe("summary helpers", () => {
  it("filtra los análisis de un día concreto", () => {
    const list = [
      saved("2026-11-01T08:00:00.000Z", 300),
      saved("2026-10-31T22:00:00.000Z", 500),
    ];
    const day = new Date("2026-11-01T12:00:00.000Z");
    const result = analysesForDay(list, day);
    expect(result.map((item) => item.analysis.totals.calories)).toEqual([300]);
  });

  it("suma totales redondeando", () => {
    const totals = sumTotals([
      saved("2026-11-01T08:00:00.000Z", 300.4),
      saved("2026-11-01T13:00:00.000Z", 200.4),
    ]);
    expect(totals).toEqual({
      calories: 501,
      protein: 20.5,
      carbohydrates: 41,
      fat: 10.1,
    });
  });

  it("calcula porcentajes acotados", () => {
    expect(percentOf(500, 2000)).toBe(25);
    expect(percentOf(5000, 2000)).toBe(100);
    expect(percentOf(100, 0)).toBe(0);
  });

  it("formatea el día en español", () => {
    expect(formatDayLabel(new Date(2026, 9, 14))).toBe("MIÉRCOLES, 14 OCTUBRE");
  });

  it("formatea tiempos relativos", () => {
    const now = new Date(2026, 10, 1, 13, 0);
    expect(formatRelativeTime(new Date(2026, 10, 1, 12, 48), now)).toBe(
      "hace 12 min",
    );
    expect(formatRelativeTime(new Date(2026, 10, 1, 10, 0), now)).toBe(
      "hace 3 h",
    );
    expect(formatRelativeTime(new Date(2026, 9, 31, 22, 0), now)).toBe("ayer");
    expect(formatRelativeTime(new Date(2026, 9, 20, 9, 5), now)).toBe(
      "20 oct, 09:05",
    );
  });

  it("elige saludo y comida según la hora", () => {
    expect(greetingForHour(9)).toBe("Buenos días");
    expect(greetingForHour(17)).toBe("Buenas tardes");
    expect(greetingForHour(23)).toBe("Buenas noches");
    expect(mealLabelForHour(8)).toBe("Desayuno");
    expect(mealLabelForHour(14)).toBe("Almuerzo");
    expect(mealLabelForHour(21)).toBe("Cena");
  });

  it("resume la confianza solo cuando el servidor la envía", () => {
    expect(averageConfidence([{}, {}])).toBeNull();
    expect(averageConfidence([{ confidence: 0.9 }, { confidence: 0.7 }])).toBeCloseTo(0.8);
    expect(confidenceLabel(null)).toBeNull();
    expect(confidenceLabel(0.8)).toBe("confianza alta");
    expect(confidenceLabel(0.6)).toBe("confianza media");
    expect(confidenceLabel(0.2)).toBe("confianza baja");
  });
});

describe("historial por días", () => {
  // Fechas construidas en hora local para no depender de la zona del runner.
  const at = (day: number, hour: number, minute = 0): Date =>
    new Date(2026, 10, day, hour, minute);
  const now = at(21, 15);

  it("formatTime muestra horas y minutos con dos cifras", () => {
    expect(formatTime(at(21, 9, 5))).toBe("09:05");
    expect(formatTime(at(21, 13, 30))).toBe("13:30");
  });

  it("formatDayHeading distingue hoy, ayer y fechas anteriores", () => {
    expect(formatDayHeading(at(21, 8), now)).toBe("Hoy");
    expect(formatDayHeading(at(20, 23), now)).toBe("Ayer");
    expect(formatDayHeading(at(18, 12), now)).toBe("Miércoles, 18 de noviembre");
    expect(formatDayHeading(new Date(2025, 11, 31, 12), now)).toBe(
      "Miércoles, 31 de diciembre de 2025",
    );
  });

  it("groupByDay agrupa por día local, en orden, con sus totales", () => {
    const list = [
      saved(at(21, 14).toISOString(), 600),
      saved(at(21, 8).toISOString(), 300),
      saved(at(20, 21).toISOString(), 500),
      saved(at(18, 13).toISOString(), 700),
    ];

    const groups = groupByDay(list, now);

    expect(groups.map((group) => group.label)).toEqual([
      "Hoy",
      "Ayer",
      "Miércoles, 18 de noviembre",
    ]);
    expect(groups.map((group) => group.items.length)).toEqual([2, 1, 1]);
    expect(groups[0].totals).toEqual({
      calories: 900,
      protein: 20.5,
      carbohydrates: 41,
      fat: 10.1,
    });
    expect(groups[0].key).toBe("2026-11-21");
  });

  it("groupByDay devuelve lista vacía sin comidas", () => {
    expect(groupByDay([], now)).toEqual([]);
  });
});
