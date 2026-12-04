type LogLevel = "info" | "warn" | "error";

function emit(level: LogLevel, event: string, context?: Record<string, unknown>) {
  const entry = {
    level,
    event,
    timestamp: new Date().toISOString(),
    ...context,
  };
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  info: (event: string, context?: Record<string, unknown>) =>
    emit("info", event, context),
  warn: (event: string, context?: Record<string, unknown>) =>
    emit("warn", event, context),
  error: (event: string, context?: Record<string, unknown>) =>
    emit("error", event, context),
};

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}
