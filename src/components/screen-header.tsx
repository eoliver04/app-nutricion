import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GlassIconButton } from "@/components/ui/glass";
import { useAppColors } from "@/hooks/use-app-colors";

export function goBackOrHome() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/");
  }
}

/** Cabecera sin fondo: botón atrás de cristal opcional y título grande. */
export function ScreenHeader({
  title,
  subtitle,
  showBack = true,
}: {
  title: string;
  subtitle?: string;
  showBack?: boolean;
}) {
  const colors = useAppColors();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      {showBack ? (
        <View style={styles.buttons}>
          <GlassIconButton
            sf="chevron.left"
            ion="chevron-back"
            label="Volver"
            onPress={goBackOrHome}
          />
        </View>
      ) : null}
      <Text
        style={[styles.title, { color: colors.text }]}
        accessibilityRole="header"
      >
        {title}
      </Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 20 },
  buttons: { flexDirection: "row", marginBottom: 12 },
  title: { fontSize: 34, fontWeight: "700", letterSpacing: 0.3 },
  subtitle: { fontSize: 15, marginTop: 4 },
});
