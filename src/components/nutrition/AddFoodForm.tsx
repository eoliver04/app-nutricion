import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { PrimaryButton } from "@/components/ui/primary-button";
import { Fonts, Radius } from "@/constants/theme";
import { parseGrams } from "@/features/nutrition/edit";
import {
  MAX_FOOD_NAME_LENGTH,
  MIN_SUGGEST_LENGTH,
  resolveFood,
  suggestFoods,
} from "@/features/nutrition/foods-api";
import type { NutritionFood } from "@/features/nutrition/types";
import { useAppColors } from "@/hooks/use-app-colors";

const SUGGEST_DELAY_MS = 300;
const DEFAULT_GRAMS = "100";

/**
 * Formulario para añadir a mano un alimento que la foto no ha visto: nombre
 * y gramos. El servidor lo busca y devuelve sus nutrientes.
 */
export function AddFoodForm({
  onAdd,
}: {
  onAdd: (food: NutritionFood) => void;
}) {
  const colors = useAppColors();
  const [name, setName] = useState("");
  const [grams, setGrams] = useState(DEFAULT_GRAMS);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Un nombre elegido de la lista no vuelve a pedir sugerencias.
  const pickedRef = useRef<string | null>(null);

  useEffect(() => {
    const text = name.trim();
    if (text.length < MIN_SUGGEST_LENGTH || pickedRef.current === name) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      suggestFoods(text)
        .then((names) => {
          if (!cancelled) setSuggestions(names);
        })
        .catch(() => {
          if (!cancelled) setSuggestions([]);
        });
    }, SUGGEST_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [name]);

  const handleAdd = async () => {
    if (loading) return;
    const cleanName = name.trim();
    const parsedGrams = parseGrams(grams);
    if (cleanName === "") {
      setError("Escribe el nombre del alimento.");
      return;
    }
    if (parsedGrams === null || parsedGrams <= 0) {
      setError("Escribe los gramos: un número mayor que 0 y hasta 2000.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      onAdd(await resolveFood(cleanName, parsedGrams));
      pickedRef.current = null;
      setName("");
      setGrams(DEFAULT_GRAMS);
      setSuggestions([]);
    } catch (caught: unknown) {
      setError(
        caught instanceof Error
          ? caught.message
          : "No se pudo añadir. Inténtalo de nuevo.",
      );
    } finally {
      setLoading(false);
    }
  };

  const fieldStyle = {
    color: colors.text,
    backgroundColor: colors.field,
    borderColor: colors.separator,
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.backgroundElement }]}>
      <Text style={[styles.title, { color: colors.text }]}>Añadir alimento</Text>
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        Si falta algo en el plato, escríbelo con sus gramos.
      </Text>

      <View style={styles.row}>
        <TextInput
          value={name}
          onChangeText={(text) => {
            pickedRef.current = null;
            setName(text);
          }}
          placeholder="Ej.: plátano"
          placeholderTextColor={colors.textSecondary}
          maxLength={MAX_FOOD_NAME_LENGTH}
          autoCapitalize="sentences"
          autoCorrect={false}
          returnKeyType="next"
          editable={!loading}
          style={[styles.input, styles.nameInput, fieldStyle]}
          accessibilityLabel="Nombre del alimento"
        />
        <TextInput
          value={grams}
          onChangeText={setGrams}
          keyboardType="decimal-pad"
          inputMode="decimal"
          returnKeyType="done"
          selectTextOnFocus
          maxLength={6}
          editable={!loading}
          onSubmitEditing={() => void handleAdd()}
          style={[styles.input, styles.gramsInput, fieldStyle]}
          accessibilityLabel="Gramos del alimento"
        />
        <Text style={[styles.unit, { color: colors.textSecondary }]}>g</Text>
      </View>

      {suggestions.length > 0 ? (
        <View style={styles.suggestions} accessibilityLabel="Alimentos que ya has guardado">
          {suggestions.map((suggestion) => (
            <Pressable
              key={suggestion}
              onPress={() => {
                pickedRef.current = suggestion;
                setName(suggestion);
                setSuggestions([]);
              }}
              style={[styles.chip, { backgroundColor: colors.field, borderColor: colors.separator }]}
              accessibilityRole="button"
              accessibilityLabel={`Usar ${suggestion}`}
            >
              <Text style={[styles.chipText, { color: colors.text }]} numberOfLines={1}>
                {suggestion}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {error ? (
        <Text
          style={[styles.error, { color: colors.dangerText }]}
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : null}

      <PrimaryButton
        variant="secondary"
        label="Añadir"
        icon={{ sf: "plus", ion: "add" }}
        onPress={() => void handleAdd()}
        loading={loading}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.card, padding: 16, gap: 12 },
  title: { fontSize: 17, fontWeight: "600" },
  hint: { fontSize: 13, lineHeight: 18, marginTop: -6 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  input: {
    height: 44,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 0,
    fontSize: 17,
  },
  nameInput: { flex: 1, minWidth: 0 },
  gramsInput: {
    width: 84,
    paddingHorizontal: 8,
    fontFamily: Fonts?.rounded,
    fontWeight: "700",
    textAlign: "center",
  },
  unit: { fontSize: 15 },
  suggestions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxWidth: "100%",
  },
  chipText: { fontSize: 15 },
  error: { fontSize: 13, lineHeight: 18 },
});
