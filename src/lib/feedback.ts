import { Platform } from "react-native";
import * as Haptics from "expo-haptics";
let enabled = false;
let last = 0;
export function configureHaptics(value: boolean) {
  enabled = value;
}
export function feedback(
  kind: "selection" | "light" | "success" | "warning" | "error" = "selection",
) {
  if (!enabled || Platform.OS === "web") return;
  const now = Date.now();
  if ((kind === "selection" || kind === "light") && now - last < 60) return;
  last = now;
  const operation =
    kind === "light"
      ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      : kind === "selection"
        ? Haptics.selectionAsync()
        : Haptics.notificationAsync(
            kind === "success"
              ? Haptics.NotificationFeedbackType.Success
              : kind === "error"
                ? Haptics.NotificationFeedbackType.Error
                : Haptics.NotificationFeedbackType.Warning,
          );
  void operation.catch(() => {});
}
