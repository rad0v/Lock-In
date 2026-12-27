import {
  getLog,
  targetForDate,
  type Commitment,
  type CheckIn,
} from "./commitments";
export type HistoryResult =
  "all" | "success" | "partial" | "missed" | "unlogged";
export type HistoryFilters = {
  result: HistoryResult;
  path: "all" | "build" | "quit";
  status: "all" | "completed" | "broken";
};
export const defaultHistoryFilters: HistoryFilters = {
  result: "all",
  path: "all",
  status: "all",
};
export const historyResultLabels: Record<HistoryResult, string> = {
  all: "All results",
  success: "Completed",
  partial: "Partial",
  missed: "Missed",
  unlogged: "Not logged",
};
export function historyResult(
  c: Commitment,
  logs: CheckIn[],
  date: string,
): Exclude<HistoryResult, "all"> {
  const log = getLog(logs, c, date);
  if (log?.outcome === "missed" || c.failureDate === date) return "missed";
  if (log && log.count >= targetForDate(c)) return "success";
  if (log) return "partial";
  return "unlogged";
}
export function matchesHistory(
  c: Commitment,
  filters: HistoryFilters,
  logs?: CheckIn[],
  date?: string,
) {
  return (
    (filters.path === "all" || filters.path === c.path) &&
    (filters.status === "all" || filters.status === c.status) &&
    (!date ||
      !logs ||
      filters.result === "all" ||
      filters.result === historyResult(c, logs, date))
  );
}
