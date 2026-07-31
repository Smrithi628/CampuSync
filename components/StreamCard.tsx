/**
 * StreamCard — tappable card for each department/stream.
 */
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from "react-native-reanimated";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const STREAM_META: Record<string, { icon: string; colorKey: string }> = {
  CSE: { icon: "laptop", colorKey: "streamCSE" },
  ECE: { icon: "chip", colorKey: "streamECE" },
  EEE: { icon: "lightning-bolt", colorKey: "streamEEE" },
  Mechanical: { icon: "cog", colorKey: "streamMech" },
  Civil: { icon: "bridge", colorKey: "streamCivil" },
  Biotechnology: { icon: "dna", colorKey: "streamBio" },
};

interface Props {
  stream: string;
  eventCount: number;
  onPress: () => void;
}

export default function StreamCard({ stream, eventCount, onPress }: Props) {
  const colors = useColors();
  const scale = useSharedValue(1);
  const meta = STREAM_META[stream] ?? { icon: "school", colorKey: "primary" };
  const possibleColor = colors[meta.colorKey as keyof typeof colors];
  const streamColor = typeof possibleColor === "string" ? possibleColor : colors.primary;

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      style={[styles.card, { backgroundColor: colors.card, borderColor: streamColor + "30" }, animStyle]}
      onPressIn={() => { scale.value = withSpring(0.95); }}
      onPressOut={() => { scale.value = withSpring(1); }}
      onPress={onPress}
    >
      <View style={[styles.iconWrap, { backgroundColor: streamColor + "20" }]}>
        <MaterialCommunityIcons name={meta.icon as any} size={28} color={streamColor} />
      </View>
      <Text style={[styles.name, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
        {stream}
      </Text>
      <Text style={[styles.count, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
        {eventCount} {eventCount === 1 ? "event" : "events"}
      </Text>
      <View style={[styles.dot, { backgroundColor: streamColor }]} />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "47%",
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1.5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  name: {
    fontSize: 15,
    marginBottom: 4,
  },
  count: {
    fontSize: 13,
  },
  dot: {
    position: "absolute",
    top: 14,
    right: 14,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
