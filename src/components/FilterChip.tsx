import React from "react";
import { Pressable } from "react-native";
import { Label } from "./ui";
import { StateMotion } from "./motion";
import { color } from "../theme";
import { feedback } from "../lib/feedback";
export function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <StateMotion value={selected}>
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={label}
        accessibilityState={{ checked: selected }}
        onPress={() => {
          if (!selected) feedback();
          onPress();
        }}
        style={({ pressed }) => ({
          minHeight: 48,
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderWidth: 1,
          borderColor: selected ? color.ink.primary : color.ink.muted,
          borderRadius: 24,
          justifyContent: "center",
          backgroundColor: selected ? color.ink.primary : color.surface.panel,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Label
          size={13}
          style={{ color: selected ? "#FFFFFF" : color.ink.primary }}
        >
          {label}
        </Label>
      </Pressable>
    </StateMotion>
  );
}
