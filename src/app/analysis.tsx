import { router, useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { showAlert } from "@/components/ui/show-alert";
import { AddFoodForm } from "@/components/nutrition/AddFoodForm";
import { AnalysisOverview } from "@/components/nutrition/AnalysisOverview";
import {
  FoodAnalysisList,
  type GramsEditor,
} from "@/components/nutrition/FoodAnalysisList";
import { ScanningPill, ScanningView } from "@/components/nutrition/ScanningView";
import { goBackOrHome, ScreenHeader } from "@/components/screen-header";
import { AppIcon } from "@/components/ui/app-icon";
import { EmptyState } from "@/components/ui/empty-state";
import { GlassIconButton } from "@/components/ui/glass";
import { PrimaryButton } from "@/components/ui/primary-button";
import { ScreenBackground } from "@/components/ui/screen-background";
import {
  BottomTabInset,
  Fonts,
  MaxContentWidth,
  Radius,
} from "@/constants/theme";
import { percentOf } from "@/features/nutrition/summary";
import { analyzeFood } from "@/features/nutrition/api";
import {
  applyGrams,
  formatGrams,
  parseGrams,
} from "@/features/nutrition/edit";
import {
  pickFoodPhoto,
  takeFoodPhoto,
} from "@/features/nutrition/image-picker";
import {
  deleteMeal,
  getMeal,
  saveMeal,
} from "@/features/nutrition/meals-api";
import { toSavedAnalysis } from "@/features/nutrition/use-saved-analyses";
import type {
  NutritionFood,
  NutritionImage,
  SavedAnalysis,
} from "@/features/nutrition/types";
import { useUserSettings } from "@/features/profile/use-user-settings";
import { useAppColors } from "@/hooks/use-app-colors";

type Params = {
  id?: string;
  imageUri?: string;
  imageName?: string;
  imageType?: string;
  requestId?: string;
};

type NavJob =
  | { kind: "open"; requestId: string; id: string }
  | { kind: "analyze"; requestId: string; image: NutritionImage };

type ScreenState = {
  current: SavedAnalysis | null;
  previewUri: string | null;
  busy: boolean;
};

const IDLE: ScreenState = { current: null, previewUri: null, busy: false };

/** Gramos que el usuario está editando, ligados al análisis en pantalla. */
type GramsDraft = { id: string; values: string[] };

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Inténtalo de nuevo en unos segundos.";

const first = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

/**
 * Peticiones ya atendidas en esta sesión. Vive fuera del componente para que
 * un remontaje de la pestaña no vuelva a analizar (y guardar) la misma foto.
 */
const handledRequests = new Set<string>();

function showAnalysisError(error: unknown) {
  showAlert(
    "No se pudo analizar el plato",
    error instanceof Error ? error.message : "Inténtalo de nuevo en unos segundos.",
  );
}

/**
 * Analiza la foto y devuelve un borrador: vive solo en esta pantalla hasta
 * que el usuario pulsa «Guardar comida» (sin `mealId` todavía).
 */
async function analyzeDraft(
  image: NutritionImage,
  signal: AbortSignal,
): Promise<SavedAnalysis> {
  const analysis = await analyzeFood(image, { signal });
  const now = new Date();
  return {
    id: `draft-${now.getTime()}`,
    createdAt: now.toISOString(),
    analysis,
  };
}

/** Borrador vacío para apuntar una comida a mano, sin foto. */
function emptyDraft(): SavedAnalysis {
  const now = new Date();
  return {
    id: `draft-${now.getTime()}`,
    createdAt: now.toISOString(),
    analysis: {
      foods: [],
      totals: { calories: 0, protein: 0, carbohydrates: 0, fat: 0 },
    },
  };
}

/** Comida guardada en el servidor. */
async function openMeal(mealId: string): Promise<SavedAnalysis | null> {
  const meal = await getMeal(mealId);
  return meal ? toSavedAnalysis(meal) : null;
}

export default function AnalysisScreen() {
  const colors = useAppColors();
  const insets = useSafeAreaInsets();
  const { settings } = useUserSettings();
  const params = useLocalSearchParams<Params>();

  const savedId = first(params.id);
  const imageUri = first(params.imageUri);
  const imageName = first(params.imageName);
  const imageType = first(params.imageType);
  const requestId = first(params.requestId);

  // Cada navegación a esta pestaña trae un `requestId` nuevo: o bien abre un
  // análisis guardado (`id`) o bien lanza uno nuevo (`imageUri`).
  const navJob = useMemo<NavJob | null>(() => {
    if (!requestId) return null;
    if (savedId) return { kind: "open", requestId, id: savedId };
    if (imageUri) {
      return {
        kind: "analyze",
        requestId,
        image: { uri: imageUri, fileName: imageName, mimeType: imageType },
      };
    }
    return null;
  }, [imageName, imageType, imageUri, requestId, savedId]);

  const [state, setState] = useState<ScreenState>(IDLE);
  const [settledRequestId, setSettledRequestId] = useState<string>();
  const [draft, setDraft] = useState<GramsDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!navJob || handledRequests.has(navJob.requestId)) return;
    handledRequests.add(navJob.requestId);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const task: Promise<SavedAnalysis | null> =
      navJob.kind === "open"
        ? openMeal(navJob.id)
        : analyzeDraft(navJob.image, controller.signal);

    task
      .then((saved) => {
        if (controller.signal.aborted) return;
        if (!saved) {
          showAlert("Comida no encontrada", "Puede que la hayas borrado.");
        }
        setState({
          current: saved,
          // La foto no se guarda: solo se ve la del análisis recién hecho.
          previewUri: navJob.kind === "analyze" ? navJob.image.uri : null,
          busy: false,
        });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        showAnalysisError(error);
        setState({
          current: null,
          previewUri: navJob.kind === "analyze" ? navJob.image.uri : null,
          busy: false,
        });
      })
      .finally(() => {
        if (!controller.signal.aborted) setSettledRequestId(navJob.requestId);
        if (abortRef.current === controller) abortRef.current = null;
      });
  }, [navJob]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const runLocal = async (image: NutritionImage) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ current: null, previewUri: image.uri, busy: true });
    try {
      const saved = await analyzeDraft(image, controller.signal);
      if (controller.signal.aborted) return;
      setState({ current: saved, previewUri: image.uri, busy: false });
    } catch (error: unknown) {
      if (controller.signal.aborted) return;
      showAnalysisError(error);
      setState((previous) => ({ ...previous, busy: false }));
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  };

  const pick = async (
    picker: () => Promise<NutritionImage | null>,
    errorMessage: string,
  ) => {
    try {
      const image = await picker();
      if (image) await runLocal(image);
    } catch {
      showAlert("Error", errorMessage);
    }
  };

  const handleCamera = () => pick(takeFoodPhoto, "No se pudo acceder a la cámara.");
  const handleGallery = () =>
    pick(pickFoodPhoto, "No se pudo acceder a la galería.");

  const handleManual = () => {
    abortRef.current?.abort();
    setDraft(null);
    setState({ current: emptyDraft(), previewUri: null, busy: false });
  };

  const navPending = navJob !== null && settledRequestId !== navJob.requestId;
  const isLoading = state.busy || navPending;
  const current = navPending ? null : state.current;
  const previewUri =
    navPending && navJob?.kind === "analyze"
      ? navJob.image.uri
      : state.previewUri;

  const handleDelete = () => {
    if (!current) return;
    const { mealId } = current;
    // Un borrador no está guardado en ningún sitio: basta con salir.
    if (!mealId) {
      setState(IDLE);
      setDraft(null);
      router.replace("/");
      return;
    }
    showAlert(
      "Eliminar comida",
      "Se quitará del historial y del resumen diario.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteMeal(mealId);
            } catch (error: unknown) {
              showAlert("No se pudo eliminar", errorMessage(error));
              return;
            }
            setState(IDLE);
            router.replace("/");
          },
        },
      ],
    );
  };

  // Una comida ya guardada en el servidor no se edita; un análisis sin
  // confirmar muestra los nutrientes reescalados a los gramos que se escriben.
  const isSaved = Boolean(current?.mealId);
  const gramsTexts = useMemo(
    () =>
      current && draft?.id === current.id
        ? draft.values
        : (current?.analysis.foods.map((food) => formatGrams(food.grams)) ?? []),
    [current, draft],
  );
  const invalidGrams = useMemo(
    () =>
      new Set(
        gramsTexts.flatMap((text, index) =>
          parseGrams(text) === null ? [index] : [],
        ),
      ),
    [gramsTexts],
  );
  const analysis = useMemo(
    () =>
      current && !isSaved
        ? applyGrams(current.analysis, gramsTexts)
        : current?.analysis,
    [current, gramsTexts, isSaved],
  );
  const canSave = !isSaved && (analysis?.foods.length ?? 0) > 0;

  const editor: GramsEditor | undefined =
    current && canSave
      ? {
          values: gramsTexts,
          invalid: invalidGrams,
          onChange: (index, text) =>
            setDraft({
              id: current.id,
              values: gramsTexts.map((value, i) => (i === index ? text : value)),
            }),
        }
      : undefined;

  // Alimento añadido a mano: entra al borrador como uno más de la lista.
  const handleAddFood = (food: NutritionFood) => {
    if (!current || isSaved) return;
    setState((previous) => ({
      ...previous,
      current: {
        ...current,
        analysis: {
          ...current.analysis,
          foods: [...current.analysis.foods, food],
        },
      },
    }));
    setDraft({
      id: current.id,
      values: [...gramsTexts, formatGrams(food.grams)],
    });
  };

  const handleSave = async () => {
    if (!current || !analysis || saving) return;
    if (invalidGrams.size > 0) {
      showAlert(
        "Revisa los gramos",
        "Escribe un número entre 0 y 2000 en cada alimento.",
      );
      return;
    }
    setSaving(true);
    try {
      const meal = await saveMeal(
        analysis.foods,
        current.createdAt,
        // Sin foto, la comida se ha apuntado entera a mano.
        previewUri ? "photo" : "manual",
      );
      // La pantalla pasa a mostrar lo que calculó y guardó el servidor.
      const saved: SavedAnalysis = {
        id: meal.mealId,
        mealId: meal.mealId,
        createdAt: current.createdAt,
        analysis: meal.analysis,
      };
      setState((previous) => ({ ...previous, current: saved }));
      setDraft(null);
    } catch (error: unknown) {
      showAlert("No se pudo guardar la comida", errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const totals = analysis?.totals;
  const hasResult = current !== null;
  const bottomPadding = insets.bottom + BottomTabInset + 32;

  if (isLoading) {
    // Con foto: escaneo a pantalla completa. Sin foto (se abre una comida
    // guardada): solo la píldora de estado.
    return previewUri ? (
      <ScanningView imageUri={previewUri} />
    ) : (
      <View style={[styles.flex, { backgroundColor: colors.background }]}>
        <ScreenBackground />
        <View style={[styles.centered, { paddingBottom: bottomPadding }]}>
          <ScanningPill />
        </View>
      </View>
    );
  }

  if (!hasResult || !current) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.background }]}>
        <ScreenBackground />
        <ScrollView
          style={styles.flex}
          contentContainerStyle={{ paddingBottom: bottomPadding }}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.container, { maxWidth: MaxContentWidth }]}>
            <ScreenHeader title="Análisis" showBack={false} />
            <View style={styles.emptyWrapper}>
              <EmptyState
                sf="camera"
                ion="camera-outline"
                title="Aún no has analizado ningún plato"
                message="Captura una foto de tu comida o selecciona una imagen de la galería para obtener un desglose nutricional completo al instante."
              >
                <PrimaryButton
                  label="Hacer foto"
                  icon={{ sf: "camera", ion: "camera-outline" }}
                  onPress={() => void handleCamera()}
                />
                <PrimaryButton
                  variant="secondary"
                  label="Galería"
                  icon={{ sf: "photo.on.rectangle", ion: "images-outline" }}
                  onPress={() => void handleGallery()}
                />
                <PrimaryButton
                  variant="secondary"
                  label="Añadir a mano"
                  icon={{ sf: "square.and.pencil", ion: "create-outline" }}
                  onPress={handleManual}
                />
              </EmptyState>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  const macroRows = [
    {
      label: "Proteínas",
      grams: totals?.protein ?? 0,
      goal: settings.proteinGoal,
      color: colors.protein,
    },
    {
      label: "Carbohidratos",
      grams: totals?.carbohydrates ?? 0,
      goal: settings.carbsGoal,
      color: colors.carbs,
    },
    {
      label: "Grasas",
      grams: totals?.fat ?? 0,
      goal: settings.fatGoal,
      color: colors.fat,
    },
  ];
  const foodCount = analysis?.foods.length ?? 0;

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      {previewUri ? null : <ScreenBackground />}
      <ScrollView
        style={styles.flex}
        contentContainerStyle={{ paddingBottom: bottomPadding }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      >
        {previewUri ? (
          <Image
            source={{ uri: previewUri }}
            style={styles.photo}
            contentFit="cover"
            accessibilityLabel="Foto del plato analizado"
          />
        ) : (
          <View style={{ height: insets.top + 64 }} />
        )}

        <View
          style={[
            styles.sheet,
            { maxWidth: MaxContentWidth },
            previewUri
              ? [styles.sheetOverPhoto, { backgroundColor: colors.background }]
              : null,
          ]}
        >
          {previewUri ? (
            <View style={[styles.grabber, { backgroundColor: colors.track }]} />
          ) : null}

          <AnalysisOverview
            analysis={analysis}
            analyzedAt={new Date(current.createdAt)}
            dailyCalorieGoal={settings.dailyCalorieGoal}
          />

          {foodCount > 0 ? (
            <View style={styles.section}>
              <Text
                style={[styles.sectionTitle, { color: colors.text }]}
                accessibilityRole="header"
              >
                Resumen nutricional
              </Text>
              <View
                style={[
                  styles.nutritionCard,
                  { backgroundColor: colors.backgroundElement },
                ]}
              >
                {macroRows.map((macro) => (
                  <View
                    key={macro.label}
                    style={styles.macroRow}
                    accessible
                    accessibilityLabel={`${macro.label}: ${Math.round(macro.grams)} gramos`}
                  >
                    <View style={styles.macroHeading}>
                      <Text style={[styles.macroLabel, { color: colors.text }]}>
                        {macro.label}
                      </Text>
                      <Text style={[styles.macroValue, { color: colors.text }]}>
                        {Math.round(macro.grams)} g
                      </Text>
                    </View>
                    <View style={[styles.track, { backgroundColor: colors.track }]}>
                      <View
                        style={[
                          styles.trackFill,
                          {
                            width: `${percentOf(macro.grams, macro.goal)}%`,
                            backgroundColor: macro.color,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            {foodCount > 0 ? (
              <>
                <View style={styles.foodHeading}>
                  <Text
                    style={[styles.sectionTitle, { color: colors.text }]}
                    accessibilityRole="header"
                  >
                    {previewUri ? "Alimentos detectados" : "Alimentos"}
                  </Text>
                  <Text style={[styles.count, { color: colors.textSecondary }]}>
                    {foodCount} {foodCount === 1 ? "elemento" : "elementos"}
                  </Text>
                </View>
                {canSave ? (
                  <Text style={[styles.editHint, { color: colors.textSecondary }]}>
                    Corrige los gramos si hace falta antes de guardar. Pon 0
                    para quitar un alimento.
                  </Text>
                ) : null}
              </>
            ) : null}
            {/* Sin foto y sin alimentos aún no hay nada que listar. */}
            {foodCount > 0 || previewUri ? (
              <FoodAnalysisList foods={analysis?.foods ?? []} editor={editor} />
            ) : null}
            {isSaved ? null : <AddFoodForm onAdd={handleAddFood} />}
          </View>

          {foodCount > 0 ? (
            <View
              style={[styles.insight, { backgroundColor: colors.warningBackground }]}
            >
              <View style={styles.insightHeading}>
                <AppIcon
                  sf="sparkles"
                  ion="sparkles"
                  size={16}
                  color={colors.warningText}
                />
                <Text style={[styles.insightTitle, { color: colors.warningText }]}>
                  Recomendación del plato
                </Text>
              </View>
              <Text style={[styles.insightText, { color: colors.warningText }]}>
                {totals && totals.protein > 20
                  ? "Buen aporte de proteína para la recuperación muscular y la saciedad."
                  : "Plato ligero. Considera añadir una fuente de proteína para equilibrar los macronutrientes."}
              </Text>
            </View>
          ) : null}

          <View style={styles.footerActions}>
            {canSave ? (
              <PrimaryButton
                label="Guardar comida"
                onPress={() => void handleSave()}
                loading={saving}
              />
            ) : null}
            {isSaved ? (
              <View style={styles.savedNote} accessibilityLiveRegion="polite">
                <AppIcon
                  sf="checkmark.circle"
                  ion="checkmark-circle-outline"
                  size={16}
                  color={colors.primaryText}
                />
                <Text style={[styles.savedText, { color: colors.primaryText }]}>
                  Guardada en tu historial
                </Text>
              </View>
            ) : null}
            <PrimaryButton
              variant={canSave ? "secondary" : "primary"}
              label="Analizar otro plato"
              onPress={() => void handleCamera()}
            />
            <PrimaryButton
              variant="destructive"
              label={isSaved ? "Eliminar del historial" : "Descartar análisis"}
              icon={isSaved ? { sf: "trash", ion: "trash-outline" } : undefined}
              onPress={handleDelete}
              accessibilityLabel={
                isSaved
                  ? "Eliminar esta comida del historial"
                  : "Descartar este análisis sin guardarlo"
              }
            />
          </View>
        </View>
      </ScrollView>

      <View style={[styles.floatingHeader, { top: insets.top + 8 }]}>
        <GlassIconButton
          sf="chevron.left"
          ion="chevron-back"
          label="Volver"
          onPress={goBackOrHome}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { width: "100%", alignSelf: "center", paddingHorizontal: 16 },
  centered: { flex: 1, justifyContent: "center", paddingHorizontal: 16 },
  emptyWrapper: { marginTop: 56 },
  photo: { width: "100%", height: 340 },
  sheet: {
    width: "100%",
    alignSelf: "center",
    paddingHorizontal: 16,
    gap: 24,
  },
  sheetOverPhoto: {
    marginTop: -36,
    paddingTop: 12,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 3,
    alignSelf: "center",
    marginBottom: -8,
  },
  section: { gap: 12 },
  sectionTitle: { fontSize: 22, fontWeight: "700" },
  nutritionCard: { borderRadius: Radius.card, padding: 16, gap: 16 },
  macroRow: { gap: 8 },
  macroHeading: { flexDirection: "row", justifyContent: "space-between" },
  macroLabel: { fontSize: 17, fontWeight: "600" },
  macroValue: { fontFamily: Fonts?.rounded, fontSize: 17, fontWeight: "700" },
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  trackFill: { height: "100%", borderRadius: 4 },
  foodHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  count: { fontSize: 13 },
  editHint: { fontSize: 13, lineHeight: 18 },
  insight: { borderRadius: Radius.card, padding: 16, gap: 4 },
  insightHeading: { flexDirection: "row", alignItems: "center", gap: 8 },
  insightTitle: { fontSize: 17, fontWeight: "600" },
  insightText: { fontSize: 15, lineHeight: 21 },
  footerActions: { gap: 12 },
  savedNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  savedText: { fontSize: 15, fontWeight: "600" },
  floatingHeader: { position: "absolute", left: 16 },
});
