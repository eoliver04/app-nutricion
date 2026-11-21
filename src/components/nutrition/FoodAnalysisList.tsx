import { StyleSheet, Text, TextInput, View } from "react-native";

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
      <View style={[styles.card, { backgroundColor: colors.backgroundElement }]}>
        <Text style={[styles.empty, { color: colors.textSecondary }]}>
          No se han reconocido alimentos en esta foto. Prueba con más luz o
          acercando la cámara al plato.
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.backgroundElement }]}>
      {foods.map((food, index) => (
        <View
          key={`${index}-${food.name}`}
          style={[
            styles.row,
            index < foods.length - 1 && {
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            },
          ]}
          accessible
          accessibilityLabel={`${food.name}, ${Math.round(food.grams)} gramos, ${Math.round(food.calories)} kilocalorías, ${Math.round(food.protein)} gramos de proteína, ${Math.round(food.carbohydrates)} de carbohidratos y ${Math.round(food.fat)} de grasa`}
        >
          <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.iconText, { color: colors.primary }]}>◈</Text>
          </View>
          <View style={styles.main}>
            <Text style={[styles.name, { color: colors.text }]}>{food.name}</Text>
            {editor ? (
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
                      borderColor: editor.invalid.has(index)
                        ? colors.danger
                        : colors.border,
                    },
                  ]}
                  accessibilityLabel={`Gramos de ${food.name}`}
                />
                <Text style={[styles.unit, { color: colors.textSecondary }]}>
                  g · {Math.round(food.calories)} kcal
                </Text>
              </View>
            ) : (
              <Text style={[styles.weight, { color: colors.textSecondary }]}>
                {Math.round(food.grams)}g · {Math.round(food.calories)} kcal
              </Text>
            )}
            {food.usdaMatch ? (
              <Text
                style={[styles.match, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                USDA: {food.usdaMatch}
              </Text>
            ) : (
              <Text style={[styles.match, { color: colors.warningTextMuted }]}>
                Sin coincidencia en USDA
              </Text>
            )}
          </View>
          <View style={styles.macros}>
            <Text style={[styles.macro, { color: colors.text }]}>
              {Math.round(food.protein)}g P
            </Text>
            <Text style={[styles.macro, { color: colors.textSecondary }]}>
              {Math.round(food.carbohydrates)}g C · {Math.round(food.fat)}g G
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, paddingHorizontal: 15 },
  empty: { fontSize: 13, lineHeight: 18, paddingVertical: 22, textAlign: "center" },
  row: { minHeight: 76, flexDirection: "row", alignItems: "center", paddingVertical: 10 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  iconText: { fontSize: 18 },
  main: { flex: 1, marginLeft: 12 },
  name: { fontSize: 13, fontWeight: "700" },
  weight: { fontSize: 11, marginTop: 4 },
  unit: { fontSize: 11 },
  editRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  gramsInput: {
    minWidth: 58,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
  match: { fontSize: 10, marginTop: 3 },
  macros: { alignItems: "flex-end" },
  macro: { fontSize: 10, marginTop: 3 },
});
