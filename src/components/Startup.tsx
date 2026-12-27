import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { color } from "../theme";
import Svg, { Path, Rect, Circle } from "react-native-svg";
import { reportAppError } from "../lib/crash-reporting";

export function StartupScreen({
  failed = false,
  onRetry,
}: {
  failed?: boolean;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.root}>
      <View accessible accessibilityLabel="LockIn" style={styles.mark}>
        <Svg width={72} height={72} viewBox="0 0 100 100">
          <Rect
            x={25}
            y={43}
            width={50}
            height={37}
            rx={6}
            stroke={color.canvas.focus}
            strokeWidth={5.6}
            fill="none"
          />
          <Path
            d="M34 43V31a16 16 0 0 1 32 0v12M50 58v7"
            stroke={color.canvas.focus}
            strokeWidth={5.6}
            fill="none"
            strokeLinecap="round"
          />
          <Circle cx={80} cy={80} r={6} fill={color.accent.mint} />
        </Svg>
      </View>
      <Text accessibilityRole="header" style={styles.brand}>
        LockIn
      </Text>
      <Text style={styles.caption}>
        {failed
          ? "LockIn couldn’t open. Please try again. If this continues, install the latest build."
          : "A promise to yourself."}
      </Text>
      {failed ? (
        onRetry && (
          <Pressable
            accessibilityRole="button"
            onPress={onRetry}
            style={styles.button}
          >
            <Text style={styles.buttonText}>TRY AGAIN</Text>
          </Pressable>
        )
      ) : (
        <ActivityIndicator
          accessibilityLabel="Loading LockIn"
          color={color.ink.primary}
          style={{ marginTop: 32 }}
        />
      )}
    </View>
  );
}

export class StartupBoundary extends React.Component<
  React.PropsWithChildren,
  { failed: boolean; revision: number }
> {
  state = { failed: false, revision: 0 };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    reportAppError(error, "startup");
    void SplashScreen.hideAsync().catch(() => {});
  }
  render() {
    return this.state.failed ? (
      <StartupScreen
        failed
        onRetry={() =>
          this.setState(({ revision }) => ({
            failed: false,
            revision: revision + 1,
          }))
        }
      />
    ) : (
      <React.Fragment key={this.state.revision}>
        {this.props.children}
      </React.Fragment>
    );
  }
}
const styles = StyleSheet.create({
  root: {
    flex: 1,
    minHeight: 400,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.canvas.focus,
    padding: 32,
  },
  mark: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: color.ink.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  brand: { fontSize: 32, fontWeight: "700", color: color.ink.primary },
  caption: {
    maxWidth: 300,
    textAlign: "center",
    color: color.ink.secondary,
    fontSize: 15,
    lineHeight: 24,
    marginTop: 12,
  },
  button: {
    backgroundColor: color.ink.primary,
    padding: 18,
    marginTop: 28,
    minHeight: 56,
  },
  buttonText: { color: "#FFFFFF", fontWeight: "600" },
});
