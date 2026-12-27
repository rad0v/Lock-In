import * as Sentry from "@sentry/react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";
import { scrubCrashEvent, type CrashStage } from "./crash-privacy";

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
export const crashReportingEnabled = Boolean(
  dsn &&
  !__DEV__ &&
  Platform.OS !== "web" &&
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient,
);

if (crashReportingEnabled) {
  Sentry.init({
    dsn,
    environment: Constants.expoConfig?.extra?.appEnvironment || "preview",
    enableNative: true,
    enableNativeCrashHandling: true,
    enableNdk: true,
    enableNativeNagger: false,
    sendDefaultPii: false,
    maxBreadcrumbs: 0,
    attachScreenshot: false,
    attachViewHierarchy: false,
    enableLogs: false,
    enableAutoPerformanceTracing: false,
    enableUserInteractionTracing: false,
    enableCaptureFailedRequests: false,
    beforeBreadcrumb: () => null,
    beforeSend: (event, hint) => {
      // Attachments can contain screenshots or application data.
      hint.attachments = [];
      return scrubCrashEvent(event);
    },
  });
  Sentry.setTag("lockin.stage", "startup");
}

export function markCrashStage(stage: CrashStage) {
  if (crashReportingEnabled) Sentry.setTag("lockin.stage", stage);
}

export function reportAppError(
  error: unknown,
  operation: "startup" | "cloud" | "commitment.create",
  code?: string,
) {
  if (!crashReportingEnabled) return;
  Sentry.withScope((scope) => {
    scope.setTag("lockin.operation", operation);
    if (code && /^[A-Z0-9]{3,12}$/.test(code))
      scope.setTag("lockin.code", code);
    Sentry.captureException(
      error instanceof Error ? error : new Error("LockIn operation failed"),
    );
  });
}

export async function sendDiagnosticReport() {
  if (!crashReportingEnabled) return false;
  Sentry.withScope((scope) => {
    scope.setTag("lockin.operation", "diagnostic.test");
    Sentry.captureException(new Error("LockIn diagnostic verification"));
  });
  return Sentry.flush();
}
