import { StyleSheet, Text, TextInput, View } from "react-native";

import { AppIcon } from "@/components/ui/app-icon";
import { EmptyState } from "@/components/ui/empty-state";
import { Fonts, Radius } from "@/constants/theme";
import type { NutritionFood } from "@/features/nutrition/types";
import { useAppColors } from "@/hooks/use-app-colors";

/** Edición de gramos: un texto por alimento, en el mismo orden que `foods`. */
export type GramsEditor = {
  values: string[];
  onChange: (index: number, text: string) => void;
  /** Índices cuyo texto no es un número de gramos válido. */
  invalid: ReadonlySet<number>;
};

export function FoodAnalysisList({
  foods,
  editor,
}: {
  foods: NutritionFood[];
  /** Si se pasa, los gramos de cada alimento se pueden editar. */
  editor?: GramsEditor;
}) {
  const colors = useAppColors();

  if (foods.length === 0) {
    return (
      <EmptyState
        sf="magnifyingglass"
        ion="search-outline"
        title="Sin alimentos"
        message="No se han reconocido alimentos en esta foto. Prueba con más luz o acercando la cámara al plato."
      />
    );
  }

  return (
    <View style={styles.list}>
      {foods.map((food, index) => {
        const isInvalid = editor?.invalid.has(index) ?? false;
        const macroTotal = food.protein + food.carbohydrates + food.fat;
        const share = (grams: number) =>
          macroTotal > 0 ? Math.round((grams / macroTotal) * 100) : 0;
        const macros = [
          { label: "Proteína", grams: food.protein, color: colors.protein },
          { label: "Carbs", grams: food.carbohydrates, color: colors.carbs },
          { label: "Grasas", grams: food.fat, color: colors.fat },
        ];

        return (
          <View
            key={`${index}-${food.name}`}
            style={[styles.card, { backgroundColor: colors.backgroundElement }]}
          >
            <View
              accessible={!editor}
              accessibilityLabel={`${food.name}, ${Math.round(food.grams)} gramos, ${Math.round(food.calories)} kilocalorías, ${Math.round(food.protein)} gramos de proteína, ${Math.round(food.carbohydrates)} de carbohidratos y ${Math.round(food.fat)} de grasa`}
              style={styles.cardBody}
            >
              {editor ? (
                <>
                  <Text style={[styles.name, { color: colors.text }]}>{food.name}</Text>
                  <View style={styles.editRow}>
                    <TextInput
                      value={editor.values[index] ?? ""}
                      onChangeText={(text) => editor.onChange(index, text)}
                      keyboardType="decimal-pad"
                      inputMode="decimal"
                      returnKeyType="done"
                      selectTextOnFocus
                      maxLength={6}
                      style={[
                        styles.gramsInput,
                        {
                          color: colors.text,
                          backgroundColor: colors.field,
                          borderColor: isInvalid ? colors.danger : colors.separator,
                        },
                      ]}
                      accessibilityLabel={`Gramos de ${food.name}`}
                    />
                    <Text style={[styles.unit, { color: colors.textSecondary }]}>
                      g · {Math.round(food.calories)} kcal
                    </Text>
                  </View>
                  {isInvalid ? (
                    <Text
                      style={[styles.error, { color: colors.dangerText }]}
                      accessibilityLiveRegion="polite"
                    >
                      Escribe un número entre 0 y 2000.
                    </Text>
                  ) : null}
                </>
              ) : (
                <View style={styles.readRow}>
                  <Text style={[styles.name, styles.flex, { color: colors.text }]}>
                    {food.name}
                  </Text>
                  <Text style={[styles.unit, { color: colors.textSecondary }]}>
                    <Text style={[styles.grams, { color: colors.text }]}>
                      {Math.round(food.grams)}
                    </Text>{" "}
                    g · {Math.round(food.calories)} kcal
                  </Text>
                </View>
              )}

              {food.usdaMatch ? (
                <Text
                  style={[styles.match, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  USDA: {food.usdaMatch}
                </Text>
              ) : (
                <View style={styles.noMatch}>
                  <AppIcon
                    sf="exclamationmark.circle"
                    ion="alert-circle-outline"
                    size={14}
                    color={colors.warningTextMuted}
                  />
                  <Text style={[styles.match, { color: colors.warningTextMuted }]}>
                    Sin coincidencia en USDA
                  </Text>
                </View>
              )}

              <View style={styles.macros}>
                {macros.map((macro) => (
                  <View key={macro.label} style={styles.macro}>
                    <View style={[styles.vTrack, { backgroundColor: colors.track }]}>
                      <View
                        style={[
                          styles.vFill,
                          {
                            height: `${Math.max(share(macro.grams), 3)}%`,
                            backgroundColor: macro.color,
                          },
                        ]}
                      />
                    </View>
                    <View>
                      <Text style={[styles.macroValue, { color: colors.text }]}>
                        {Math.round(macro.grams)}g
                      </Text>
                      <Text style={[styles.macroLabel, { color: colors.textSecondary }]}>
                        {macro.label}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { gap: 12 },
  card: { borderRadius: Radius.card, padding: 16 },
  cardBody: { gap: 12 },
  name: { fontSize: 17, fontWeight: "600" },
  readRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  grams: { fontFamily: Fonts?.rounded, fontWeight: "700" },
  unit: { fontSize: 15 },
  editRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  gramsInput: {
    width: 84,
    height: 44,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 0,
    fontFamily: Fonts?.rounded,
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
  },
  error: { fontSize: 13, marginTop: -6 },
  match: { fontSize: 13, flexShrink: 1 },
  noMatch: { flexDirection: "row", alignItems: "center", gap: 4 },
  macros: { flexDirection: "row", gap: 12 },
  macro: { flex: 1, flexDirection: "row", alignItems: "flex-end", gap: 8 },
  vTrack: {
    width: 6,
    height: 36,
    borderRadius: 3,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  vFill: { width: "100%", borderRadius: 3 },
  macroValue: { fontFamily: Fonts?.rounded, fontSize: 17, fontWeight: "700" },
  macroLabel: { fontSize: 13 },
});
