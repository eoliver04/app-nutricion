import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppIcon } from "@/components/ui/app-icon";
import { Fonts } from "@/constants/theme";
import { mealLabelForHour } from "@/features/nutrition/summary";
import type { SavedAnalysis } from "@/features/nutrition/types";
import { useAppColors } from "@/hooks/use-app-colors";

/** Fila de una comida guardada; al pulsarla se abre su detalle. */
export function MealRow({
  item,
  when,
  showDivider,
}: {
  item: SavedAnalysis;
  /** Momento ya formateado: "hace 2 h", "13:05"... */
  when: string;
  showDivider: boolean;
}) {
  const colors = useAppColors();
  const mealLabel = mealLabelForHour(new Date(item.createdAt).getHours());
  const calories = Math.round(item.analysis.totals.calories);
  const foodNames = item.analysis.foods
    .map((food) => food.name)
    .slice(0, 3)
    .join(", ");

  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/analysis",
          params: { id: item.id, requestId: String(Date.now()) },
        })
      }
      style={({ pressed }) => [
        styles.row,
        showDivider && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.separator,
        },
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${mealLabel}, ${when}, ${foodNames || "sin alimentos"}, ${calories} kilocalorías`}
    >
      <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
        <AppIcon sf="fork.knife" ion="restaurant-outline" size={22} color={colors.primaryText} />
      </View>
      <View style={styles.copy}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
          {foodNames || "Sin alimentos detectados"}
        </Text>
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          {mealLabel} · {when}
        </Text>
      </View>
      <Text style={[styles.kcal, { color: colors.text }]}>{calories} kcal</Text>
      <AppIcon sf="chevron.right" ion="chevron-forward" size={14} color={colors.textSecondary} weight="semibold" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
  },
  pressed: { opacity: 0.6 },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  copy: { flex: 1, gap: 2 },
  name: { fontSize: 17, fontWeight: "600" },
  meta: { fontSize: 13 },
  kcal: { fontFamily: Fonts?.rounded, fontSize: 15, fontWeight: "700" },
});
