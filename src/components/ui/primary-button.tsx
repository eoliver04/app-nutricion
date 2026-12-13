import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { AppIcon, type IonName, type SFName } from "@/components/ui/app-icon";
import { GlassSurface } from "@/components/ui/glass";
import { useAppColors } from "@/hooks/use-app-colors";

export type ButtonVariant = "primary" | "secondary" | "destructive";

export type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  /** primary: tinte de la app; secondary: cristal neutro; destructive: cristal con texto rojo. */
  variant?: ButtonVariant;
  icon?: { sf: SFName; ion: IonName };
  accessibilityLabel?: string;
};

const BUTTON_HEIGHT = 52;

/** Vibración ligera al pulsar; en web no hay motor háptico. */
export async function lightImpact(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Dispositivos sin háptica: ignoramos.
  }
}

/** Botón cápsula: todo el ancho disponible, escala al pulsar y spinner. */
export function PrimaryButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = "primary",
  icon,
  accessibilityLabel,
}: PrimaryButtonProps) {
  const colors = useAppColors();
  const scale = useSharedValue(1);
  const isInactive = disabled || loading;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const contentColor =
    variant === "primary"
      ? colors.onPrimary
      : variant === "destructive"
        ? colors.dangerText
        : colors.text;

  const content = (
    <>
      {loading ? <ActivityIndicator color={contentColor} /> : null}
      {!loading && icon ? (
        <AppIcon sf={icon.sf} ion={icon.ion} size={18} color={contentColor} weight="medium" />
      ) : null}
      <Text style={[styles.label, { color: contentColor }]} numberOfLines={1}>
        {label}
      </Text>
    </>
  );

  return (
    <Pressable
      onPress={() => {
        void lightImpact();
        onPress();
      }}
      onPressIn={() => {
        scale.set(withSpring(0.97, { damping: 15, stiffness: 300 }));
      }}
      onPressOut={() => {
        scale.set(withSpring(1, { damping: 15, stiffness: 300 }));
      }}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isInactive, busy: loading }}
      style={styles.pressable}
    >
      <Animated.View style={[isInactive && styles.inactive, animatedStyle]}>
        {variant === "primary" ? (
          <LinearGradient
            colors={[colors.primary, colors.primaryText]}
            style={[styles.button, { shadowColor: colors.primary }, styles.primaryShadow]}
          >
            {content}
          </LinearGradient>
        ) : (
          <GlassSurface interactive style={styles.button}>
            {content}
          </GlassSurface>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: { alignSelf: "stretch" },
  button: {
    height: BUTTON_HEIGHT,
    borderRadius: BUTTON_HEIGHT / 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 20,
  },
  primaryShadow: {
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  inactive: { opacity: 0.45 },
  label: { fontSize: 17, fontWeight: "600" },
});
