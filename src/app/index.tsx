import { router } from "expo-router";
import { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DailySummaryCard } from "@/components/nutrition/DailySummaryCard";
import { DashboardHeader } from "@/components/nutrition/DashboardHeader";
import { HistoryList } from "@/components/nutrition/HistoryList";
import { ScreenBackground } from "@/components/ui/screen-background";
import { BottomTabInset, MaxContentWidth } from "@/constants/theme";
import { analysesForDay, sumTotals } from "@/features/nutrition/summary";
import { useSavedAnalyses } from "@/features/nutrition/use-saved-analyses";
import { useToday } from "@/features/nutrition/use-today";
import { useUserSettings } from "@/features/profile/use-user-settings";
import { useAppColors } from "@/hooks/use-app-colors";

export default function HomeScreen() {
  const colors = useAppColors();
  const insets = useSafeAreaInsets();
  const { analyses, error } = useSavedAnalyses();
  const { settings } = useUserSettings();

  // El resumen es solo de hoy: a las 00:00 `now` cambia y vuelve a cero sin
  // tocar la base de datos (las comidas de días anteriores siguen en el historial).
  const now = useToday();
  const today = useMemo(() => analysesForDay(analyses, now), [analyses, now]);
  const todayTotals = useMemo(() => sumTotals(today), [today]);

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenBackground />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + BottomTabInset + 32,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, { maxWidth: MaxContentWidth }]}>
          <DashboardHeader name={settings.name} />
          <DailySummaryCard
            totals={todayTotals}
            settings={settings}
            mealsCount={today.length}
          />
          {error ? (
            <View
              style={[styles.loadError, { backgroundColor: colors.dangerSoft }]}
              accessibilityLiveRegion="polite"
            >
              <Text style={[styles.loadErrorText, { color: colors.dangerText }]}>
                No se pudo actualizar el historial: {error}
              </Text>
            </View>
          ) : null}
          <HistoryList analyses={today} />
          <Text
            style={[styles.footerAction, { color: colors.textSecondary }]}
            onPress={() => router.push("/profile")}
            accessibilityRole="link"
          >
            Ajusta tus objetivos desde tu{" "}
            <Text style={[styles.footerLink, { color: colors.primaryText }]}>
              perfil
            </Text>
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { width: "100%", alignSelf: "center", paddingHorizontal: 16 },
  loadError: { borderRadius: 16, padding: 12, marginBottom: 16 },
  loadErrorText: { fontSize: 14, lineHeight: 19, fontWeight: "500" },
  footerAction: {
    textAlign: "center",
    fontSize: 13,
    marginTop: 20,
    paddingBottom: 8,
  },
  footerLink: { fontWeight: "600" },
});
