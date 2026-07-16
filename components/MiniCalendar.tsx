/**
 * MiniCalendar — monthly calendar with visible event bubble indicators.
 */
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

interface Props {
  eventDates: string[];
  onDayPress?: (dateStr: string) => void;
  selectedDate?: string | null;
}

export default function MiniCalendar({ eventDates, onDayPress, selectedDate }: Props) {
  const colors = useColors();
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const eventSet = new Set(
    eventDates.map((d) => {
      const dt = new Date(d);
      return `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
    })
  );

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.nav}>
        <Pressable onPress={prevMonth} style={styles.navBtn}>
          <Feather name="chevron-left" size={20} color={colors.foreground} />
        </Pressable>

        <Text style={[styles.monthLabel, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
          {MONTHS[viewMonth]} {viewYear}
        </Text>

        <Pressable onPress={nextMonth} style={styles.navBtn}>
          <Feather name="chevron-right" size={20} color={colors.foreground} />
        </Pressable>
      </View>

      <View style={styles.dayRow}>
        {DAYS.map((d) => (
          <Text key={d} style={[styles.dayHeader, { color: colors.mutedForeground }]}>
            {d}
          </Text>
        ))}
      </View>

      <View style={[styles.grid, { borderColor: colors.border }]}>
        {cells.map((day, i) => {
          if (!day) {
            return (
              <View
                key={`empty-${i}`}
                style={[styles.cell, { borderColor: colors.border }]}
              />
            );
          }

          const key = `${viewYear}-${viewMonth}-${day}`;
          const hasEvent = eventSet.has(key);

          const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const isSelected = selectedDate === dateStr;

          const isToday =
            today.getFullYear() === viewYear &&
            today.getMonth() === viewMonth &&
            today.getDate() === day;

          return (
            <Pressable
              key={key}
              style={[styles.cell, { borderColor: colors.border }]}
              onPress={() => onDayPress?.(dateStr)}
            >
              <View
                style={[
                  styles.dateBubble,
                  hasEvent && { backgroundColor: colors.primary },
                  isToday && !hasEvent && { backgroundColor: colors.success },
                  isSelected && !hasEvent && {
                    borderColor: colors.primary,
                    borderWidth: 2,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.dayNum,
                    {
                      color: hasEvent || isToday ? "#fff" : colors.foreground,
                      fontFamily: "Inter_600SemiBold",
                    },
                    isSelected && !hasEvent && { color: colors.primary },
                  ]}
                >
                  {day}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  nav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  navBtn: {
    padding: 6,
  },
  monthLabel: {
    fontSize: 16,
  },
  dayRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  dayHeader: {
    flex: 1,
    textAlign: "center",
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    borderWidth: 1,
    borderRadius: 10,
    overflow: "hidden",
  },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  dateBubble: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  dayNum: {
    fontSize: 13,
  },
});