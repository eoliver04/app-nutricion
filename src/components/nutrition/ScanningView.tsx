import { Image } from "expo-image";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GlassSurface } from "@/components/ui/glass";
import { BottomTabInset } from "@/constants/theme";
import { useAppColors } from "@/hooks/use-app-colors";

/** Píldora de cristal con el estado del análisis. */
export function ScanningPill() {
  const colors = useAppColors();
  return (
    <GlassSurface style={styles.pill} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.primaryText} />
      <View style={styles.pillCopy}>
        <Text style={[styles.pillTitle, { color: colors.text }]}>
          Analizando tu plato con IA...
        </Text>
        <Text style={[styles.pillSubtitle, { color: colors.textSecondary }]}>
          Identificando alimentos, porciones y valor nutricional
        </Text>
      </View>
    </GlassSurface>
  );
}

/** Foto del plato a pantalla completa con línea de escaneo animada. */
export function ScanningView({ imageUri }: { imageUri: string }) {
  const colors = useAppColors();
  const insets = useSafeAreaInsets();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withRepeat(
        withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      ),
    );
  }, [progress]);

  const lineStyle = useAnimatedStyle(() => ({
    top: `${22 + progress.get() * 46}%`,
  }));

  return (
    <View style={styles.flex}>
      <Image
        source={{ uri: imageUri }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        accessibilityLabel="Foto del plato que se está analizando"
      />
      <Animated.View
        style={[
          styles.line,
          { backgroundColor: "#FFFFFF", shadowColor: colors.primary },
          lineStyle,
        ]}
      />
      <View
        style={[
          styles.pillWrapper,
          { bottom: insets.bottom + BottomTabInset + 24 },
        ]}
      >
        <ScanningPill />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#000000" },
  line: {
    position: "absolute",
    left: 28,
    right: 28,
    height: 3,
    borderRadius: 2,
    shadowOpacity: 0.9,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  pillWrapper: { position: "absolute", left: 16, right: 16 },
  pill: {
    borderRadius: 32,
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  pillCopy: { flex: 1, gap: 2 },
  pillTitle: { fontSize: 17, fontWeight: "600" },
  pillSubtitle: { fontSize: 13 },
});
