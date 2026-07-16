/**
 * StatsRow — horizontal stat pills for dashboards.
 */
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { MaterialCommunityIcons } from "@expo/vector-icons";

interface Stat {
  label: string;
  value: string | number;
  icon: string;
  color: string;
}

interface Props {
  stats: Stat[];
}

export default function StatsRow({ stats }: Props) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      {stats.map((s, i) => (
        <View key={i} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.iconWrap, { backgroundColor: s.color + "20" }]}>
            <MaterialCommunityIcons name={s.icon as any} size={20} color={s.color} />
          </View>
          <Text style={[styles.value, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
            {s.value}
          </Text>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>{s.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  card: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  value: {
    fontSize: 22,
    marginBottom: 2,
  },
  label: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
