import {
  TabList,
  TabSlot,
  TabTrigger,
  Tabs,
  type TabListProps,
  type TabTriggerSlotProps,
} from "expo-router/ui";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";

import { AppIcon, type IonName, type SFName } from "@/components/ui/app-icon";
import { WebTabBarGap, WebTabBarHeight } from "@/constants/theme";
import { useScan } from "@/features/nutrition/use-scan";
import { useAppColors } from "@/hooks/use-app-colors";
import { useColorScheme } from "@/hooks/use-color-scheme";

/**
 * Barra de pestañas en web: cápsula flotante abajo, como en la app, con el
 * botón «Escanear plato» a su derecha. El cristal se imita con desenfoque CSS.
 */
export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <FloatingTabBar>
          <TabTrigger name="index" href="/" asChild>
            <TabButton sf="house.fill" ion="home" label="Inicio" />
          </TabTrigger>
          <TabTrigger name="analysis" href="/analysis" asChild>
            <TabButton sf="viewfinder" ion="scan-outline" label="Análisis" />
          </TabTrigger>
          <TabTrigger name="history" href="/history" asChild>
            <TabButton sf="clock" ion="time-outline" label="Historial" />
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild>
            <TabButton sf="person" ion="person-outline" label="Perfil" />
          </TabTrigger>
        </FloatingTabBar>
      </TabList>
    </Tabs>
  );
}

/** Relleno translúcido + desenfoque del contenido que pasa por debajo. */
function useGlassStyle(): ViewStyle {
  const colors = useAppColors();
  const isDark = useColorScheme() === "dark";
  return {
    backgroundColor: isDark ? "rgba(44, 45, 49, 0.7)" : "rgba(255, 255, 255, 0.7)",
    borderColor: colors.glassBorder,
    // Propiedades CSS que react-native-web pasa tal cual al navegador.
    ...({
      backdropFilter: "blur(22px) saturate(180%)",
      WebkitBackdropFilter: "blur(22px) saturate(180%)",
      boxShadow: isDark
        ? "0 10px 30px rgba(0, 0, 0, 0.55)"
        : "0 10px 30px rgba(23, 33, 29, 0.14)",
    } as ViewStyle),
  };
}

function FloatingTabBar({ children, style: _style, ...props }: TabListProps) {
  const colors = useAppColors();
  const glass = useGlassStyle();
  const { isPreparing, scanWithCamera } = useScan();

  return (
    <View {...props} style={styles.wrapper} pointerEvents="box-none">
      <View style={styles.bar} pointerEvents="box-none">
        <View style={[styles.capsule, glass]}>{children}</View>
        <Pressable
          onPress={() => void scanWithCamera()}
          disabled={isPreparing}
          accessibilityRole="button"
          accessibilityLabel="Escanear plato"
          accessibilityState={{ disabled: isPreparing, busy: isPreparing }}
          style={({ pressed }) => [styles.scan, glass, pressed && styles.pressed]}
        >
          {isPreparing ? (
            <ActivityIndicator color={colors.primaryText} />
          ) : (
            <AppIcon sf="camera.fill" ion="camera" size={26} color={colors.primaryText} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

function TabButton({
  sf,
  ion,
  label,
  isFocused,
  ...props
}: TabTriggerSlotProps & { sf: SFName; ion: IonName; label: string }) {
  const colors = useAppColors();
  const color = isFocused ? colors.primaryText : colors.textSecondary;
  return (
    <Pressable
      {...(props as Record<string, unknown>)}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: Boolean(isFocused) }}
      style={({ pressed }) => [
        styles.tab,
        isFocused && { backgroundColor: colors.glassSelected },
        pressed && styles.pressed,
      ]}
    >
      <AppIcon sf={sf} ion={ion} size={22} color={color} weight="medium" />
      <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  slot: { height: "100%" },
  wrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: WebTabBarGap,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  bar: {
    width: "100%",
    maxWidth: 480,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  capsule: {
    flex: 1,
    height: WebTabBarHeight,
    borderRadius: WebTabBarHeight / 2,
    borderWidth: 1,
    flexDirection: "row",
    padding: 4,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    borderRadius: (WebTabBarHeight - 8) / 2,
  },
  tabLabel: { fontSize: 10, fontWeight: "600" },
  scan: {
    width: WebTabBarHeight,
    height: WebTabBarHeight,
    borderRadius: WebTabBarHeight / 2,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.75 },
});
