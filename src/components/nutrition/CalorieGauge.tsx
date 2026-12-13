import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { useAppColors } from "@/hooks/use-app-colors";

const SIZE = 230;
const STROKE = 16;
const RADIUS = SIZE / 2;

/**
 * Medidor semicircular de calorías: arco coral sobre pista gris.
 * Se dibuja con vistas: un medio anillo que gira desde debajo de la línea
 * base, de modo que 0% queda oculto y 100% cubre todo el arco.
 */
export function CalorieGauge({
  percent,
  children,
}: {
  percent: number;
  children?: ReactNode;
}) {
  const colors = useAppColors();
  const clamped = Math.min(100, Math.max(0, percent));

  return (
    <View
      style={styles.frame}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
    >
      <View style={[styles.ring, { borderColor: colors.track }]} />
      <View
        style={[styles.rotor, { transform: [{ rotate: `${clamped * 1.8}deg` }] }]}
      >
        <View style={styles.lowerHalf}>
          <View
            style={[styles.ring, styles.ringInLower, { borderColor: colors.calories }]}
          />
        </View>
      </View>
      <View style={styles.center}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: SIZE, height: RADIUS, overflow: "hidden", alignSelf: "center" },
  ring: {
    position: "absolute",
    top: 0,
    left: 0,
    width: SIZE,
    height: SIZE,
    borderRadius: RADIUS,
    borderWidth: STROKE,
  },
  rotor: { position: "absolute", top: 0, left: 0, width: SIZE, height: SIZE },
  lowerHalf: {
    position: "absolute",
    top: RADIUS,
    left: 0,
    width: SIZE,
    height: RADIUS,
    overflow: "hidden",
  },
  ringInLower: { top: -RADIUS },
  center: { position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center" },
});
