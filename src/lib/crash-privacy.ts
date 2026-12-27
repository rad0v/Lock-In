import type { ErrorEvent, StackFrame } from "@sentry/react-native";

export type CrashStage =
  | "startup"
  | "commitment.save"
  | "commitment.saved"
  | "commitment.dialog.close"
  | "commitment.navigate"
  | "commitment.details";

function safeLocation(value?: string) {
  return value
    ?.split(/[?#]/)[0]
    .replace(/\/Users\/[^/]+|\/home\/[^/]+|[A-Z]:\\Users\\[^\\]+/gi, "[user]");
}

function frames(items?: StackFrame[]) {
  return items?.map((frame) => ({
    filename: safeLocation(frame.filename),
    abs_path: safeLocation(frame.abs_path),
    function: frame.function,
    module: frame.module,
    lineno: frame.lineno,
    colno: frame.colno,
    in_app: frame.in_app,
    platform: frame.platform,
    instruction_addr: frame.instruction_addr,
    addr_mode: frame.addr_mode,
  }));
}

// Keep stack locations and system metadata. Never send free-form app state,
// request bodies, account identifiers, UI breadcrumbs, or arbitrary messages.
export function scrubCrashEvent(event: ErrorEvent): ErrorEvent {
  const tags: Record<string, string> = {};
  for (const key of ["lockin.stage", "lockin.operation", "lockin.code"]) {
    const value = event.tags?.[key];
    if (typeof value === "string" && /^[a-zA-Z0-9_.-]{1,80}$/.test(value))
      tags[key] = value;
  }
  const contexts: NonNullable<ErrorEvent["contexts"]> = {};
  const fields = {
    app: [
      "app_identifier",
      "app_name",
      "app_version",
      "app_build",
      "in_foreground",
    ],
    os: ["name", "version", "build", "kernel_version"],
    device: [
      "family",
      "model",
      "model_id",
      "manufacturer",
      "brand",
      "arch",
      "orientation",
      "memory_size",
      "free_memory",
      "screen_width_pixels",
      "screen_height_pixels",
    ],
    runtime: ["name", "version"],
    react_native_context: [
      "react_native_version",
      "js_engine",
      "hermes_version",
      "fabric",
      "turbo_module",
      "expo_sdk_version",
    ],
  };
  for (const [name, allowed] of Object.entries(fields)) {
    const source = event.contexts?.[name];
    if (!source) continue;
    contexts[name] = Object.fromEntries(
      allowed
        .filter((key) => source[key] !== undefined)
        .map((key) => [key, source[key]]),
    );
  }
  return {
    type: event.type,
    event_id: event.event_id,
    timestamp: event.timestamp,
    level: event.level,
    platform: event.platform,
    release: event.release,
    dist: event.dist,
    environment: event.environment,
    sdk: event.sdk,
    debug_meta: event.debug_meta,
    tags,
    contexts,
    exception: event.exception && {
      values: event.exception.values?.map((exception) => ({
        type: exception.type,
        value:
          "Error message withheld; inspect stack trace and operation tags.",
        mechanism: exception.mechanism && {
          type: exception.mechanism.type,
          handled: exception.mechanism.handled,
        },
        stacktrace: exception.stacktrace && {
          frames: frames(exception.stacktrace.frames),
        },
      })),
    },
    threads: event.threads && {
      values: event.threads.values?.map((thread) => ({
        id: thread.id,
        crashed: thread.crashed,
        current: thread.current,
        stacktrace: thread.stacktrace && {
          frames: frames(thread.stacktrace.frames),
        },
      })),
    },
  };
}
