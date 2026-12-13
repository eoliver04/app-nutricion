import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { MealRow } from "@/components/nutrition/MealRow";
import { EmptyState } from "@/components/ui/empty-state";
import { Radius } from "@/constants/theme";
import { formatRelativeTime } from "@/features/nutrition/summary";
import type { SavedAnalysis } from "@/features/nutrition/types";
import { useAppColors } from "@/hooks/use-app-colors";

/** Comidas de hoy en el inicio, con acceso al historial completo. */
export function HistoryList({ analyses }: { analyses: SavedAnalysis[] }) {
  const colors = useAppColors();

  if (analyses.length === 0) {
    return (
      <EmptyState
        sf="fork.knife"
        ion="restaurant-outline"
        title="Aún no has registrado comidas hoy"
        message="Haz una foto de tu plato y guárdalo para empezar a registrar lo que comes hoy."
      />
    );
  }

  return (
    <View>
      <View style={styles.heading}>
        <View>
          <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
            Hoy
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {analyses.length}{" "}
            {analyses.length === 1 ? "comida guardada" : "comidas guardadas"}
          </Text>
        </View>
        <Pressable
          onPress={() => router.push("/history")}
          hitSlop={10}
          accessibilityRole="link"
          accessibilityLabel="Ver el historial completo"
        >
          <Text style={[styles.link, { color: colors.primaryText }]}>
            Ver todo ›
          </Text>
        </Pressable>
      </View>
      <View style={[styles.card, { backgroundColor: colors.backgroundElement }]}>
        {analyses.map((item, index) => (
          <MealRow
            key={item.id}
            item={item}
            when={formatRelativeTime(new Date(item.createdAt))}
            showDivider={index < analyses.length - 1}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  title: { fontSize: 22, fontWeight: "700" },
  subtitle: { fontSize: 13, marginTop: 2 },
  link: { fontSize: 15, fontWeight: "600" },
  card: { borderRadius: Radius.card, paddingHorizontal: 16 },
});
