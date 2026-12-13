import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { AppIcon, type IonName, type SFName } from "@/components/ui/app-icon";
import { useAppColors } from "@/hooks/use-app-colors";

/** Estado vacío o de error: icono grande, título, texto y acciones opcionales. */
export function EmptyState({
  sf,
  ion,
  title,
  message,
  tone = "neutral",
  children,
}: {
  sf: SFName;
  ion: IonName;
  title: string;
  message?: string;
  tone?: "neutral" | "error";
  children?: ReactNode;
}) {
  const colors = useAppColors();
  const isError = tone === "error";
  return (
    <View style={styles.wrapper} accessibilityLiveRegion={isError ? "polite" : "none"}>
      <View
        style={[
          styles.icon,
          { backgroundColor: isError ? colors.dangerSoft : colors.primarySoft },
        ]}
      >
        <AppIcon
          sf={sf}
          ion={ion}
          size={40}
          color={isError ? colors.dangerText : colors.primaryText}
        />
      </View>
      <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
        {title}
      </Text>
      {message ? (
        <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
      ) : null}
      {children ? <View style={styles.actions}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: "center", paddingHorizontal: 16, paddingVertical: 24, gap: 12 },
  icon: {
    width: 88,
    height: 88,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 20, fontWeight: "700", textAlign: "center" },
  message: { fontSize: 15, lineHeight: 21, textAlign: "center" },
  actions: { alignSelf: "stretch", gap: 12, marginTop: 12 },
});
