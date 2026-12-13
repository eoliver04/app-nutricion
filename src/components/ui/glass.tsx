import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type ColorValue,
  type ViewProps,
} from "react-native";

import { AppIcon, type IonName, type SFName } from "@/components/ui/app-icon";
import { useAppColors } from "@/hooks/use-app-colors";

/** Liquid Glass real solo existe en iOS 26+; en el resto se usa un relleno. */
export const HAS_LIQUID_GLASS =
  Platform.OS === "ios" && isLiquidGlassAvailable();

export type GlassSurfaceProps = ViewProps & {
  /** Tinte del cristal (por ejemplo, el color de la app en botones primarios). */
  tintColor?: ColorValue;
  /** El cristal reacciona al toque (brillo y escala del sistema). */
  interactive?: boolean;
};

/**
 * Superficie de la capa de controles: barra de pestañas, botones, hojas y
 * diálogos. No se anida: el contenido va en tarjetas opacas.
 */
export function GlassSurface({
  style,
  tintColor,
  interactive = false,
  children,
  ...rest
}: GlassSurfaceProps) {
  const colors = useAppColors();

  if (HAS_LIQUID_GLASS) {
    return (
      <GlassView
        glassEffectStyle="regular"
        tintColor={tintColor}
        isInteractive={interactive}
        style={style}
        {...rest}
      >
        {children}
      </GlassView>
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        {
          backgroundColor: tintColor ?? colors.glassFallback,
          borderColor: colors.glassBorder,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

/** Botón circular de cristal de 44 pt para cabeceras (atrás, cerrar...). */
export function GlassIconButton({
  sf,
  ion,
  label,
  onPress,
  size = 44,
  color,
}: {
  sf: SFName;
  ion: IonName;
  label: string;
  onPress: () => void;
  size?: number;
  color?: string;
}) {
  const colors = useAppColors();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <GlassSurface
        interactive
        style={[
          styles.iconButton,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
      >
        <AppIcon sf={sf} ion={ion} size={size * 0.45} color={color ?? colors.text} weight="medium" />
      </GlassSurface>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fallback: {
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  iconButton: { alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.75 },
});
