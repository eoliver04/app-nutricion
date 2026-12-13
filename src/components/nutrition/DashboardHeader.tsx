import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Fonts } from "@/constants/theme";
import { formatDayLabel, greetingForHour } from "@/features/nutrition/summary";
import { useAppColors } from "@/hooks/use-app-colors";

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** Avatar circular con las iniciales del usuario. */
export function InitialsAvatar({ name, size = 44 }: { name: string; size?: number }) {
  const colors = useAppColors();
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.protein,
        },
      ]}
    >
      <Text style={[styles.avatarText, { fontSize: size * 0.36 }]}>
        {initialsOf(name)}
      </Text>
    </View>
  );
}

export function DashboardHeader({
  name,
  now = new Date(),
}: {
  name: string;
  now?: Date;
}) {
  const colors = useAppColors();
  const greeting = greetingForHour(now.getHours());

  return (
    <View style={styles.header}>
      <View style={styles.copy}>
        <Text style={[styles.eyebrow, { color: colors.textSecondary }]}>
          {formatDayLabel(now)}
        </Text>
        <Text
          style={[styles.greeting, { color: colors.text }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          accessibilityRole="header"
        >
          {name ? `${greeting}, ${name}` : greeting}
        </Text>
      </View>
      <Pressable
        onPress={() => router.push("/profile")}
        accessibilityRole="button"
        accessibilityLabel="Abrir perfil"
        hitSlop={6}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <InitialsAvatar name={name} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 12,
  },
  copy: { flex: 1, gap: 4 },
  eyebrow: { fontSize: 12, fontWeight: "600", letterSpacing: 0.7 },
  greeting: { fontSize: 28, fontWeight: "700" },
  avatar: { alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: Fonts?.rounded, fontWeight: "700", color: "#00281A" },
  pressed: { opacity: 0.7 },
});
