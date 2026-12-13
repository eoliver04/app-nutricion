import Ionicons from "@expo/vector-icons/Ionicons";
import { NativeTabs } from "expo-router/native-tabs";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppIcon } from "@/components/ui/app-icon";
import { GlassSurface } from "@/components/ui/glass";
import { lightImpact } from "@/components/ui/primary-button";
import { ScanButtonGap, ScanButtonSize, TabBarInset } from "@/constants/theme";
import { useScan } from "@/features/nutrition/use-scan";
import { useAppColors } from "@/hooks/use-app-colors";

/**
 * Barra de pestañas nativa del sistema: en iOS 26 es la cápsula flotante de
 * Liquid Glass; en versiones anteriores y en Android, la barra estándar.
 */
export default function AppTabs() {
  const colors = useAppColors();

  return (
    <View style={styles.flex}>
      <Tabs colors={colors} />
      <ScanButton />
    </View>
  );
}

/** Botón de cristal flotante: abre la cámara directamente desde cualquier pestaña. */
function ScanButton() {
  const colors = useAppColors();
  const insets = useSafeAreaInsets();
  const { isPreparing, scanWithCamera } = useScan();

  return (
    <View
      style={[
        styles.scanWrapper,
        { bottom: insets.bottom + TabBarInset + ScanButtonGap },
      ]}
      pointerEvents="box-none"
    >
      <Pressable
        onPress={() => {
          void lightImpact();
          void scanWithCamera();
        }}
        disabled={isPreparing}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel="Escanear plato"
        accessibilityState={{ disabled: isPreparing, busy: isPreparing }}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <GlassSurface interactive style={styles.scan}>
          {isPreparing ? (
            <ActivityIndicator color={colors.primaryText} />
          ) : (
            <AppIcon
              sf="camera.fill"
              ion="camera"
              size={26}
              color={colors.primaryText}
            />
          )}
        </GlassSurface>
      </Pressable>
    </View>
  );
}

function Tabs({ colors }: { colors: ReturnType<typeof useAppColors> }) {
  return (
    <NativeTabs
      // Fondo, indicador y sombra solo aplican a iOS 18 o anterior y Android;
      // en iOS 26 el sistema pinta el cristal.
      backgroundColor={colors.backgroundElement}
      indicatorColor={colors.backgroundSelected}
      shadowColor={colors.border}
      tintColor={colors.primaryText}
      labelStyle={{ selected: { color: colors.text } }}
      disableTransparentOnScrollEdge
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Inicio</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "house", selected: "house.fill" }}
          src={require("@/assets/images/tabIcons/home.png")}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="analysis">
        <NativeTabs.Trigger.Label>Análisis</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="viewfinder"
          src={require("@/assets/images/tabIcons/analysis.png")}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="history">
        <NativeTabs.Trigger.Label>Historial</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "clock", selected: "clock.fill" }}
          src={
            <NativeTabs.Trigger.VectorIcon
              family={Ionicons}
              name="calendar-outline"
            />
          }
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      {/* Visible: una pestaña oculta no admite navegación, ni siquiera con router.push. */}
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Perfil</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "person", selected: "person.fill" }}
          src={
            <NativeTabs.Trigger.VectorIcon
              family={Ionicons}
              name="person-circle-outline"
            />
          }
          renderingMode="template"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scanWrapper: { position: "absolute", right: 16 },
  scan: {
    width: ScanButtonSize,
    height: ScanButtonSize,
    borderRadius: ScanButtonSize / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.8 },
});
