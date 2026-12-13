import { StyleSheet, Text, View } from "react-native";

import { CalorieGauge } from "@/components/nutrition/CalorieGauge";
import { Fonts, Radius } from "@/constants/theme";
import { percentOf } from "@/features/nutrition/summary";
import type { NutritionTotals } from "@/features/nutrition/types";
import type { UserSettings } from "@/features/profile/settings";
import { useAppColors } from "@/hooks/use-app-colors";

export function DailySummaryCard({
  totals,
  settings,
  mealsCount,
}: {
  totals: NutritionTotals;
  settings: UserSettings;
  mealsCount: number;
}) {
  const colors = useAppColors();
  const percent = percentOf(totals.calories, settings.dailyCalorieGoal);
  const remaining = Math.max(0, settings.dailyCalorieGoal - totals.calories);

  const macros = [
    {
      label: "Proteínas",
      value: totals.protein,
      goal: settings.proteinGoal,
      color: colors.protein,
    },
    {
      label: "Carbohidratos",
      value: totals.carbohydrates,
      goal: settings.carbsGoal,
      color: colors.carbs,
    },
    {
      label: "Grasas",
      value: totals.fat,
      goal: settings.fatGoal,
      color: colors.fat,
    },
  ];

  return (
    <View style={[styles.card, { backgroundColor: colors.backgroundElement }]}>
      <Text style={[styles.eyebrow, { color: colors.textSecondary }]}>
        RESUMEN DE HOY
      </Text>
      <CalorieGauge percent={percent}>
        <Text style={[styles.calories, { color: colors.caloriesText }]}>
          {Math.round(totals.calories)}
          <Text style={styles.unit}> kcal</Text>
        </Text>
        <Text style={[styles.target, { color: colors.textSecondary }]}>
          de {settings.dailyCalorieGoal} kcal
        </Text>
      </CalorieGauge>
      <View style={styles.captions}>
        <Text style={[styles.caption, { color: colors.textSecondary }]}>
          {Math.round(remaining)} kcal restantes · {mealsCount}{" "}
          {mealsCount === 1 ? "comida" : "comidas"}
        </Text>
        <Text style={[styles.percent, { color: colors.textSecondary }]}>
          {percent}% del objetivo
        </Text>
      </View>
      <View style={styles.macroRow}>
        {macros.map((macro) => (
          <View
            key={macro.label}
            style={styles.macro}
            accessible
            accessibilityLabel={`${macro.label}: ${Math.round(macro.value)} de ${macro.goal} gramos`}
          >
            <Text
              style={[styles.label, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {macro.label}
            </Text>
            <Text style={[styles.value, { color: colors.text }]}>
              {Math.round(macro.value)}/{macro.goal}g
            </Text>
            <View style={[styles.macroTrack, { backgroundColor: colors.track }]}>
              <View
                style={[
                  styles.macroProgress,
                  {
                    width: `${percentOf(macro.value, macro.goal)}%`,
                    backgroundColor: macro.color,
                  },
                ]}
              />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.card, padding: 16, marginBottom: 24, gap: 12 },
  eyebrow: { fontSize: 12, fontWeight: "600", letterSpacing: 0.7 },
  calories: {
    fontFamily: Fonts?.rounded,
    fontSize: 40,
    lineHeight: 44,
    fontWeight: "700",
  },
  unit: { fontSize: 17 },
  target: { fontSize: 13 },
  captions: { alignItems: "center", gap: 4 },
  caption: { fontSize: 15, textAlign: "center" },
  percent: { fontSize: 13 },
  macroRow: { flexDirection: "row", gap: 12, marginTop: 4 },
  macro: { flex: 1, gap: 4 },
  label: { fontSize: 13 },
  value: { fontFamily: Fonts?.rounded, fontSize: 17, fontWeight: "700" },
  macroTrack: { height: 6, borderRadius: 3, overflow: "hidden" },
  macroProgress: { height: "100%", borderRadius: 3 },
});
