import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet } from "react-native";

import { useAppColors } from "@/hooks/use-app-colors";

/** Degradado suave en la parte superior: da al cristal algo que refractar. */
export function ScreenBackground() {
  const colors = useAppColors();
  return (
    <LinearGradient
      colors={[colors.topGradient, colors.background]}
      style={styles.gradient}
      pointerEvents="none"
    />
  );
}

const styles = StyleSheet.create({
  gradient: { position: "absolute", top: 0, left: 0, right: 0, height: 300 },
});
