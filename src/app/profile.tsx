import { useMemo, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { showAlert } from "@/components/ui/show-alert";
import { InitialsAvatar } from "@/components/nutrition/DashboardHeader";
import { ScreenHeader } from "@/components/screen-header";
import { AppIcon, type IonName, type SFName } from "@/components/ui/app-icon";
import { EmptyState } from "@/components/ui/empty-state";
import { PrimaryButton } from "@/components/ui/primary-button";
import { ScreenBackground } from "@/components/ui/screen-background";
import {
  BottomTabInset,
  Fonts,
  MaxContentWidth,
  Radius,
} from "@/constants/theme";
import { signOut } from "@/features/auth/auth-api";
import { useSession } from "@/features/auth/use-session";
import { checkBackend, getBaseUrl, type BackendCheck } from "@/features/nutrition/api";
import {
  normalizeSettings,
  type UserSettings,
} from "@/features/profile/settings";
import { clearLegacyLocalData } from "@/features/profile/local-data";
import { useUserSettings } from "@/features/profile/use-user-settings";
import { useAppColors } from "@/hooks/use-app-colors";

type Draft = Record<keyof UserSettings, string>;

const toDraft = (settings: UserSettings): Draft => ({
  name: settings.name,
  dailyCalorieGoal: String(settings.dailyCalorieGoal),
  proteinGoal: String(settings.proteinGoal),
  carbsGoal: String(settings.carbsGoal),
  fatGoal: String(settings.fatGoal),
});

type MacroColor = "protein" | "carbs" | "fat";

const GOAL_FIELDS: {
  key: keyof Draft;
  label: string;
  unit: string;
  dot?: MacroColor;
}[] = [
  { key: "dailyCalorieGoal", label: "Objetivo diario", unit: "kcal" },
  { key: "proteinGoal", label: "Proteínas", unit: "g", dot: "protein" },
  { key: "carbsGoal", label: "Carbohidratos", unit: "g", dot: "carbs" },
  { key: "fatGoal", label: "Grasas", unit: "g", dot: "fat" },
];

/** Nombre guardado en Supabase al registrarse, si lo hay. */
function useAccountName(): string {
  const { session } = useSession();
  const metadataName = session?.user.user_metadata?.name;
  return typeof metadataName === "string" ? metadataName.trim() : "";
}

export default function ProfileScreen() {
  const colors = useAppColors();
  const insets = useSafeAreaInsets();
  const { settings, isLoading, error, update } = useUserSettings();
  const accountName = useAccountName();

  // Un único nombre en toda la pantalla: el editable. Si el perfil aún no
  // tiene nombre, arrancamos con el de la cuenta.
  const initialSettings = useMemo(
    () => (settings.name ? settings : { ...settings, name: accountName }),
    [settings, accountName],
  );

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScreenBackground />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={{
          paddingBottom: insets.bottom + BottomTabInset + 32,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, { maxWidth: MaxContentWidth }]}>
          <ScreenHeader title="Mi perfil" showBack={false} />
          {isLoading ? (
            <View style={styles.loading} accessibilityLiveRegion="polite">
              <ActivityIndicator color={colors.primary} />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                Cargando perfil...
              </Text>
            </View>
          ) : error ? (
            // Sin datos del servidor no se muestra el formulario: guardar
            // encima los valores por defecto pisaría los objetivos reales.
            <View style={styles.errorState}>
              <EmptyState
                tone="error"
                sf="exclamationmark.circle"
                ion="alert-circle-outline"
                title="No se pudo cargar tu perfil"
                message={error}
              />
              <SignOutRow />
            </View>
          ) : (
            <ProfileForm
              key={initialSettings.name}
              initial={initialSettings}
              onSave={update}
            />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ProfileForm({
  initial,
  onSave,
}: {
  initial: UserSettings;
  onSave: (settings: UserSettings) => Promise<UserSettings>;
}) {
  const colors = useAppColors();
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial));
  const [isSaving, setIsSaving] = useState(false);

  const setField = (key: keyof Draft, value: string) =>
    setDraft((previous) => ({ ...previous, [key]: value }));

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const saved = await onSave(
        normalizeSettings({
          name: draft.name,
          dailyCalorieGoal: Number(draft.dailyCalorieGoal),
          proteinGoal: Number(draft.proteinGoal),
          carbsGoal: Number(draft.carbsGoal),
          fatGoal: Number(draft.fatGoal),
        }),
      );
      setDraft(toDraft(saved));
      showAlert("Guardado", "Tus objetivos se han actualizado.");
    } catch (error: unknown) {
      showAlert(
        "No se pudieron guardar los ajustes",
        error instanceof Error ? error.message : "Inténtalo de nuevo.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearHistory = () => {
    showAlert(
      "Borrar datos antiguos del dispositivo",
      "Se eliminarán los análisis, objetivos y fotos que versiones anteriores de la app guardaron en este dispositivo. Tu cuenta, tus comidas y tus objetivos actuales no se tocan.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Borrar",
          style: "destructive",
          onPress: async () => {
            await clearLegacyLocalData();
            showAlert("Datos antiguos borrados");
          },
        },
      ],
    );
  };

  return (
    <>
      <AccountHeader displayName={draft.name} />

      <Section title="Sobre ti">
        <FieldRow
          label="Nombre"
          value={draft.name}
          onChangeText={(value) => setField("name", value)}
          placeholder="¿Cómo te llamas?"
          maxLength={40}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="done"
          wide
        />
      </Section>

      <Section title="Tus objetivos">
        {GOAL_FIELDS.map((field, index) => (
          <FieldRow
            key={field.key}
            label={field.label}
            unit={field.unit}
            dotColor={field.dot ? colors[field.dot] : undefined}
            value={draft[field.key]}
            onChangeText={(value) =>
              setField(field.key, value.replace(/[^\d]/g, ""))
            }
            keyboardType="number-pad"
            maxLength={5}
            returnKeyType="done"
            accessibilityLabel={`${field.label} en ${field.unit}`}
            showDivider={index > 0}
          />
        ))}
      </Section>
      <View style={styles.saveButton}>
        <PrimaryButton
          label={isSaving ? "Guardando..." : "Guardar cambios"}
          onPress={() => void handleSave()}
          loading={isSaving}
        />
      </View>

      <SectionTitle>Servidor</SectionTitle>
      <BackendStatusCard />

      <Section title="Datos">
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          Tus comidas y tus objetivos se guardan en tu cuenta. Las fotos se
          envían al servidor únicamente para analizarlas y no se guardan.
        </Text>
        <ActionRow
          sf="trash"
          ion="trash-outline"
          label="Borrar datos antiguos del dispositivo"
          onPress={handleClearHistory}
          showDivider
        />
      </Section>

      <Section title="Cuenta">
        <SignOutRow />
      </Section>
    </>
  );
}

function SectionTitle({ children }: { children: string }) {
  const colors = useAppColors();
  return (
    <Text
      style={[styles.sectionTitle, { color: colors.textSecondary }]}
      accessibilityRole="header"
    >
      {children.toUpperCase()}
    </Text>
  );
}

/** Lista agrupada estilo iOS: título en mayúsculas y filas en una tarjeta. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  const colors = useAppColors();
  return (
    <>
      <SectionTitle>{title}</SectionTitle>
      <View style={[styles.list, { backgroundColor: colors.backgroundElement }]}>
        {children}
      </View>
    </>
  );
}

function FieldRow({
  label,
  unit,
  dotColor,
  showDivider = false,
  wide = false,
  ...inputProps
}: Omit<TextInputProps, "style"> & {
  label: string;
  unit?: string;
  dotColor?: string;
  showDivider?: boolean;
  wide?: boolean;
}) {
  const colors = useAppColors();
  return (
    <View
      style={[
        styles.row,
        showDivider && {
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.separator,
        },
      ]}
    >
      {dotColor ? <View style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
      <Text style={[styles.rowLabel, { color: colors.text }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        {...inputProps}
        placeholderTextColor={colors.textSecondary}
        style={[
          styles.rowInput,
          wide ? styles.rowInputWide : styles.rowInputNumber,
          { color: colors.text },
        ]}
      />
      {unit ? (
        <Text style={[styles.rowUnit, { color: colors.textSecondary }]}>{unit}</Text>
      ) : null}
    </View>
  );
}

function ActionRow({
  sf,
  ion,
  label,
  onPress,
  disabled = false,
  showDivider = false,
}: {
  sf: SFName;
  ion: IonName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  showDivider?: boolean;
}) {
  const colors = useAppColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled, busy: disabled }}
      style={({ pressed }) => [
        styles.row,
        showDivider && {
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.separator,
        },
        (pressed || disabled) && styles.pressed,
      ]}
    >
      <AppIcon sf={sf} ion={ion} size={18} color={colors.dangerText} />
      <Text style={[styles.rowLabel, { color: colors.dangerText }]}>{label}</Text>
    </Pressable>
  );
}

function AccountHeader({ displayName }: { displayName: string }) {
  const colors = useAppColors();
  const { session } = useSession();
  const name = displayName.trim();

  return (
    <View style={styles.account}>
      <InitialsAvatar name={name} size={96} />
      <Text style={[styles.accountName, { color: colors.text }]} numberOfLines={1}>
        {name || "Sin nombre"}
      </Text>
      <Text
        style={[styles.accountEmail, { color: colors.textSecondary }]}
        numberOfLines={1}
        selectable
      >
        {session?.user.email ?? "—"}
      </Text>
    </View>
  );
}

function SignOutRow() {
  const colors = useAppColors();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    const { error } = await signOut();
    if (error) {
      setIsSigningOut(false);
      showAlert("Error", error);
    }
    // Si sale bien, el layout raíz desmonta esta pantalla al perder la sesión.
  };

  return (
    <View style={[styles.signOut, { backgroundColor: colors.backgroundElement }]}>
      <ActionRow
        sf="rectangle.portrait.and.arrow.right"
        ion="log-out-outline"
        label={isSigningOut ? "Cerrando sesión..." : "Cerrar sesión"}
        onPress={() => void handleSignOut()}
        disabled={isSigningOut}
      />
    </View>
  );
}

function BackendStatusCard() {
  const colors = useAppColors();
  const [result, setResult] = useState<BackendCheck | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  let configuredUrl: string;
  try {
    configuredUrl = getBaseUrl();
  } catch {
    configuredUrl = "(sin configurar)";
  }

  const handleCheck = async () => {
    setIsChecking(true);
    try {
      setResult(await checkBackend());
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.backgroundElement }]}>
      <Text style={[styles.cardHint, { color: colors.textSecondary }]} selectable>
        URL configurada: {configuredUrl}
      </Text>
      <PrimaryButton
        variant="secondary"
        label={isChecking ? "Comprobando..." : "Comprobar conexión con el servidor"}
        icon={{ sf: "server.rack", ion: "server-outline" }}
        onPress={() => void handleCheck()}
        loading={isChecking}
      />
      {result ? (
        <View
          style={[
            styles.result,
            { backgroundColor: result.ok ? colors.primarySoft : colors.dangerSoft },
          ]}
          accessibilityLiveRegion="polite"
        >
          <AppIcon
            sf={result.ok ? "checkmark.circle" : "exclamationmark.circle"}
            ion={result.ok ? "checkmark-circle-outline" : "alert-circle-outline"}
            size={18}
            color={result.ok ? colors.onPrimarySoft : colors.dangerText}
          />
          <Text
            style={[
              styles.resultText,
              { color: result.ok ? colors.onPrimarySoft : colors.dangerText },
            ]}
            selectable
          >
            {result.ok
              ? `Conectado (HTTP ${result.status}) en ${result.elapsedMs} ms`
              : `Sin conexión tras ${result.elapsedMs} ms. ${result.detail ?? ""}`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { width: "100%", alignSelf: "center", paddingHorizontal: 16 },
  loading: { alignItems: "center", gap: 12, marginTop: 56 },
  loadingText: { fontSize: 15 },
  errorState: { marginTop: 32, gap: 16 },
  account: { alignItems: "center", gap: 4, marginBottom: 24 },
  accountName: { fontSize: 22, fontWeight: "700", marginTop: 8 },
  accountEmail: { fontSize: 15 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.7,
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  list: { borderRadius: Radius.card, overflow: "hidden", marginBottom: 24 },
  row: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  rowLabel: { flex: 1, fontSize: 17 },
  rowInput: { fontSize: 17, textAlign: "right", paddingVertical: 12 },
  rowInputWide: { flex: 1.4 },
  rowInputNumber: { minWidth: 72, fontFamily: Fonts?.rounded, fontWeight: "700" },
  rowUnit: { fontSize: 15, width: 34 },
  saveButton: { marginTop: -8, marginBottom: 24 },
  hint: { fontSize: 15, lineHeight: 21, paddingHorizontal: 16, paddingVertical: 14 },
  card: { borderRadius: Radius.card, padding: 16, gap: 12, marginBottom: 24 },
  cardHint: { fontSize: 13, lineHeight: 18 },
  result: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: Radius.inner,
    padding: 12,
  },
  resultText: { flex: 1, fontSize: 14, lineHeight: 19, fontWeight: "500" },
  signOut: { borderRadius: Radius.card, overflow: "hidden" },
  pressed: { opacity: 0.6 },
});
