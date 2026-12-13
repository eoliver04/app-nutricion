import Ionicons from "@expo/vector-icons/Ionicons";
import { SymbolView, type SymbolViewProps } from "expo-symbols";

export type SFName = Extract<SymbolViewProps["name"], string>;
export type IonName = keyof typeof Ionicons.glyphMap;

/** Icono SF Symbols en iOS; en el resto de plataformas cae a Ionicons. */
export function AppIcon({
  sf,
  ion,
  size = 22,
  color,
  weight = "regular",
}: {
  sf: SFName;
  ion: IonName;
  size?: number;
  color: string;
  weight?: "regular" | "medium" | "semibold";
}) {
  return (
    <SymbolView
      name={sf}
      size={size}
      tintColor={color}
      weight={weight}
      resizeMode="scaleAspectFit"
      fallback={<Ionicons name={ion} size={size} color={color} />}
    />
  );
}
