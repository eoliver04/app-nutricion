import "@/global.css";

import { Platform } from "react-native";

/**
 * Paleta de la app. Todos los componentes deben leer los colores desde aquí
 * (vía `useAppColors`) para que el modo claro y el oscuro se vean bien.
 */
export const Colors = {
  light: {
    text: "#17211D",
    textSecondary: "#60646C",
    background: "#FFFFFF",
    backgroundElement: "#F0F0F3",
    backgroundSelected: "#E0E1E6",
    border: "rgba(120, 140, 130, 0.15)",
    primary: "#1A9B6B",
    onPrimary: "#FFFFFF",
    onPrimaryMuted: "#D6F5E8",
    primarySoft: "#D7F4E8",
    onPrimarySoft: "#176547",
    surfaceTint: "#F0F8F4",
    track: "#DCDDE2",
    warningBackground: "#FFF5D8",
    warningIconBackground: "#FFE8A2",
    warningText: "#6E4B00",
    warningTextMuted: "#856A2C",
    danger: "#D16054",
    dangerText: "#B0443A",
    dangerSoft: "#FBE9E6",
    primaryText: "#127A53",
    calories: "#F0785A",
    caloriesText: "#C9492B",
    topGradient: "#D5F3E5",
    separator: "rgba(23, 33, 29, 0.1)",
    field: "#FFFFFF",
    glassFallback: "rgba(255, 255, 255, 0.92)",
    glassSelected: "rgba(255, 255, 255, 0.9)",
    glassBorder: "rgba(23, 33, 29, 0.08)",
    scrim: "rgba(0, 0, 0, 0.32)",
    protein: "#36C98F",
    carbs: "#F5B94C",
    fat: "#F27D6B",
  },
  dark: {
    text: "#FFFFFF",
    textSecondary: "#B0B4BA",
    background: "#000000",
    backgroundElement: "#212225",
    backgroundSelected: "#2E3135",
    border: "rgba(160, 180, 170, 0.2)",
    primary: "#2DBF86",
    onPrimary: "#00281A",
    onPrimaryMuted: "#0C3326",
    primarySoft: "#163D30",
    onPrimarySoft: "#8CE0BC",
    surfaceTint: "#1B2A24",
    track: "#3A3B40",
    warningBackground: "#3A2E0E",
    warningIconBackground: "#5C4612",
    warningText: "#FFE2A0",
    warningTextMuted: "#D9C28A",
    danger: "#D16054",
    dangerText: "#EE8478",
    dangerSoft: "#3A1D1A",
    primaryText: "#2DBF86",
    calories: "#F0785A",
    caloriesText: "#F0785A",
    topGradient: "#0C3325",
    separator: "rgba(255, 255, 255, 0.12)",
    field: "#2A2B2F",
    glassFallback: "rgba(44, 45, 49, 0.94)",
    glassSelected: "rgba(255, 255, 255, 0.16)",
    glassBorder: "rgba(255, 255, 255, 0.16)",
    scrim: "rgba(0, 0, 0, 0.55)",
    protein: "#36C98F",
    carbs: "#F5B94C",
    fat: "#F27D6B",
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
export type AppColors = (typeof Colors)[keyof typeof Colors];

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "var(--font-display)",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "var(--font-mono)",
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/** Radios concéntricos: tarjeta > elemento interior; cápsula = alto / 2. */
export const Radius = {
  card: 26,
  inner: 16,
  sheet: 34,
  capsule: 26,
} as const;

/** Alto de la barra de pestañas nativa (sin el área segura). */
export const TabBarInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
/** Botón flotante «Escanear plato», encima de la barra de pestañas. */
export const ScanButtonSize = 58;
export const ScanButtonGap = 14;
/** Espacio a dejar al final del scroll: barra de pestañas + botón flotante. */
/** Web: barra flotante propia (cápsula + cámara al lado). */
export const WebTabBarHeight = 62;
export const WebTabBarGap = 16;
export const BottomTabInset =
  Platform.select({
    web: WebTabBarHeight + WebTabBarGap,
    default: TabBarInset + ScanButtonGap + ScanButtonSize,
  }) ?? 0;
export const MaxContentWidth = 800;
