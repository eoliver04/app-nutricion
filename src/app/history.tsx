import { useMemo } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MealRow } from "@/components/nutrition/MealRow";
import { ScreenHeader } from "@/components/screen-header";
import { EmptyState } from "@/components/ui/empty-state";
import { PrimaryButton } from "@/components/ui/primary-button";
import { ScreenBackground } from "@/components/ui/screen-background";
import {
  BottomTabInset,
  Fonts,
  MaxContentWidth,
  Radius,
} from "@/constants/theme";
import {
  formatTime,
  groupByDay,
  type DayGroup,
} from "@/features/nutrition/summary";
import type { SavedAnalysis } from "@/features/nutrition/types";
import { useMealHistory } from "@/features/nutrition/use-meal-history";
import { useToday } from "@/features/nutrition/use-today";
import { useAppColors } from "@/hooks/use-app-colors";

type Section = DayGroup & { data: SavedAnalysis[] };

export default function HistoryScreen() {
  const colors = useAppColors();
  const insets = useSafeAreaInsets();
  const now = useToday();
  const {
    meals,
    hasMore,
    isLoading,
    isRefreshing,
    isLoadingMore,
    error,
    refresh,
    loadMore,
  } = useMealHistory();

  const sections = useMemo<Section[]>(() => {
    const days = groupByDay(meals, now);
    // Si quedan páginas por cargar, el día más antiguo puede estar a medias:
    // se muestra cuando llega completo para no enseñar un total falso.
    const complete = hasMore && days.length > 1 ? days.slice(0, -1) : days;
    return complete.map((day) => ({ ...day, data: day.items }));
  }, [hasMore, meals, now]);

  const shownMeals = sections.reduce((count, day) => count + day.data.length, 0);

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenBackground />
      <SectionList
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + BottomTabInset + 32 },
        ]}
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View>
            <ScreenHeader
              title="Historial"
              showBack={false}
              subtitle={
                !isLoading && shownMeals > 0
                  ? `${shownMeals} ${shownMeals === 1 ? "comida" : "comidas"} en ${sections.length} ${sections.length === 1 ? "día" : "días"}${hasMore ? " · hay más antiguas" : ""}`
                  : undefined
              }
            />
            {error ? (
              <View
                style={[styles.error, { backgroundColor: colors.dangerSoft }]}
                accessibilityLiveRegion="polite"
              >
                <Text style={[styles.errorText, { color: colors.dangerText }]}>
                  No se pudo actualizar el historial: {error}
                </Text>
              </View>
            ) : null}
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.dayHeader} accessibilityRole="header">
            <View style={styles.dayTitleRow}>
              <Text style={[styles.dayTitle, { color: colors.text }]}>
                {section.label}
              </Text>
              <Text style={[styles.dayKcal, { color: colors.text }]}>
                {Math.round(section.totals.calories)} kcal
              </Text>
            </View>
            <Text style={[styles.dayMacros, { color: colors.textSecondary }]}>
              {section.data.length}{" "}
              {section.data.length === 1 ? "comida" : "comidas"} · P{" "}
              {Math.round(section.totals.protein)} g · C{" "}
              {Math.round(section.totals.carbohydrates)} g · G{" "}
              {Math.round(section.totals.fat)} g
            </Text>
          </View>
        )}
        renderItem={({ item, index, section }) => {
          const isFirst = index === 0;
          const isLast = index === section.data.length - 1;
          return (
            <View
              style={[
                styles.rowCard,
                { backgroundColor: colors.backgroundElement },
                isFirst && styles.rowCardFirst,
                isLast && styles.rowCardLast,
              ]}
            >
              <MealRow
                item={item}
                when={formatTime(new Date(item.createdAt))}
                showDivider={!isLast}
              />
            </View>
          );
        }}
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : error ? undefined : (
            <View style={styles.empty}>
              <EmptyState
                sf="clock"
                ion="time-outline"
                title="Todavía no hay comidas guardadas"
                message="Analiza una foto de tu plato y pulsa «Guardar comida». Aquí verás todo lo que vayas registrando, día a día."
              />
            </View>
          )
        }
        ListFooterComponent={
          hasMore ? (
            <View style={styles.more}>
              <PrimaryButton
                variant="secondary"
                label={isLoadingMore ? "Cargando..." : "Cargar comidas más antiguas"}
                onPress={() => void loadMore()}
                loading={isLoadingMore}
              />
            </View>
          ) : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
    paddingHorizontal: 16,
  },
  error: { borderRadius: 16, padding: 12, marginBottom: 8 },
  errorText: { fontSize: 14, lineHeight: 19, fontWeight: "500" },
  loader: { marginTop: 40 },
  dayHeader: { marginTop: 16, marginBottom: 8, paddingHorizontal: 4 },
  dayTitleRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  dayTitle: { fontSize: 22, fontWeight: "700", flexShrink: 1 },
  dayKcal: {
    fontFamily: Fonts?.rounded,
    fontSize: 17,
    fontWeight: "700",
    marginLeft: 12,
  },
  dayMacros: { fontSize: 13, marginTop: 2 },
  rowCard: { paddingHorizontal: 16 },
  rowCardFirst: {
    borderTopLeftRadius: Radius.card,
    borderTopRightRadius: Radius.card,
  },
  rowCardLast: {
    borderBottomLeftRadius: Radius.card,
    borderBottomRightRadius: Radius.card,
  },
  empty: { marginTop: 56 },
  more: { marginTop: 24 },
});
