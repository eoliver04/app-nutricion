import { StyleSheet, Text, View } from "react-native";

import { AppIcon } from "@/components/ui/app-icon";
import { Fonts } from "@/constants/theme";
import {
  averageConfidence,
  confidenceLabel,
  formatDateTime,
  percentOf,
} from "@/features/nutrition/summary";
import type { NutritionAnalysis } from "@/features/nutrition/types";
import { useAppColors } from "@/hooks/use-app-colors";

/** Cabecera del resultado: etiqueta de IA, título, calorías y progreso diario. */
export function AnalysisOverview({
  analysis,
  analyzedAt,
  dailyCalorieGoal,
}: {
  analysis?: NutritionAnalysis;
  analyzedAt: Date;
  dailyCalorieGoal: number;
}) {
  const colors = useAppColors();
  const calories = Math.round(analysis?.totals.calories ?? 0);
  const foodCount = analysis?.foods.length ?? 0;
  const percent = percentOf(calories, dailyCalorieGoal);
  const confidence = confidenceLabel(
    averageConfidence(analysis?.foods ?? []),
  );

  return (
    <View style={styles.block}>
      <View style={styles.topline}>
        <View style={styles.badgeRow}>
          <AppIcon sf="sparkles" ion="sparkles" size={14} color={colors.primaryText} />
          <Text style={[styles.badge, { color: colors.primaryText }]}>
            ANALIZADO POR IA
          </Text>
        </View>
        <Text style={[styles.time, { color: colors.textSecondary }]}>
          {formatDateTime(analyzedAt)}
        </Text>
      </View>
      <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
        {foodCount > 0 ? "Comida analizada" : "Sin alimentos"}
      </Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {foodCount} {foodCount === 1 ? "alimento detectado" : "alimentos detectados"}
        {confidence ? ` · ${confidence}` : ""}
      </Text>
      <Text style={[styles.calories, { color: colors.caloriesText }]}>
        {calories}
        <Text style={styles.unit}> kcal estimadas</Text>
      </Text>
      <View
        style={[styles.track, { backgroundColor: colors.track }]}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: percent }}
      >
        <View
          style={[
            styles.progress,
            { width: `${percent}%`, backgroundColor: colors.calories },
          ]}
        />
      </View>
      <Text style={[styles.caption, { color: colors.textSecondary }]}>
        {percent}% de tu objetivo diario ({dailyCalorieGoal} kcal)
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 8 },
  topline: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  badge: { fontSize: 12, fontWeight: "600", letterSpacing: 0.7 },
  time: { fontSize: 13 },
  title: { fontSize: 28, fontWeight: "700" },
  subtitle: { fontSize: 15 },
  calories: {
    fontFamily: Fonts?.rounded,
    fontSize: 44,
    lineHeight: 50,
    fontWeight: "700",
    marginTop: 4,
  },
  unit: { fontSize: 17 },
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  progress: { height: "100%", borderRadius: 4 },
  caption: { fontSize: 13 },
});
