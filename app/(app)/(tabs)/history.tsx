import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  Calendar,
  Header,
  Label,
  Notice,
  Screen,
  SectionLabel,
  StatusChip,
  Button,
  ModalCard,
} from "../../../src/components/ui";
import {
  LogModal,
  TrackingRow,
  CommitmentCard,
  type LogSelection,
} from "../../../src/components/commitments";
import {
  canLog,
  dateInZone,
  formatDate,
  isScheduled,
  validDate,
} from "../../../src/domain/commitments";
import { useData } from "../../../src/state/data";
import { FilterChip } from "../../../src/components/FilterChip";
import { MotionView, StateMotion } from "../../../src/components/motion";
import {
  defaultHistoryFilters,
  historyResultLabels,
  matchesHistory,
  type HistoryFilters,
  type HistoryResult,
} from "../../../src/domain/history";
export default function History() {
  const params = useLocalSearchParams<{ date?: string }>();
  const { snapshot, now, loading, error, refresh } = useData();
  const [filters, setFilters] = useState<HistoryFilters>(defaultHistoryFilters);
  const [draftFilters, setDraftFilters] = useState(filters);
  const [filterOpen, setFilterOpen] = useState(false);
  const [date, setDate] = useState(
    params.date && validDate(params.date) ? params.date : dateInZone(now),
  );
  const [selection, setSelection] = useState<LogSelection | null>(null);
  useEffect(() => {
    if (params.date && validDate(params.date)) setDate(params.date);
  }, [params.date]);
  const scheduled = snapshot.commitments.filter((c) => isScheduled(c, date));
  const entries = scheduled.filter((c) =>
    matchesHistory(c, filters, snapshot.checkIns, date),
  );
  const past = snapshot.commitments.filter(
    (c) =>
      (c.status === "completed" || c.status === "broken") &&
      matchesHistory(c, filters),
  );
  const activeFilters = Object.values(filters).filter(
    (v) => v !== "all",
  ).length;
  return (
    <Screen header={<Header />} contentStyle={{ gap: 24, paddingTop: 12 }}>
      <SectionLabel>History</SectionLabel>
      {error && <Notice message={error} onRetry={() => void refresh()} />}
      {loading && <ActivityIndicator accessibilityLabel="Loading history" />}
      <Button
        light
        title={
          activeFilters ? `FILTER RESULTS (${activeFilters})` : "FILTER RESULTS"
        }
        icon="sliders"
        onPress={() => {
          setDraftFilters(filters);
          setFilterOpen(true);
        }}
      />
      {!!activeFilters && (
        <View style={{ gap: 12 }}>
          <Label accessibilityLiveRegion="polite" size={13}>
            {[
              filters.result !== "all"
                ? historyResultLabels[filters.result]
                : "",
              filters.path !== "all"
                ? filters.path === "build"
                  ? "Build"
                  : "Quit"
                : "",
              filters.status !== "all" ? `${filters.status} attempts` : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </Label>
          <Button
            light
            title="CLEAR FILTERS"
            onPress={() => setFilters(defaultHistoryFilters)}
          />
        </View>
      )}
      <Calendar selected={date} onSelect={setDate} />
      <Label bold>{formatDate(date)}</Label>
      <StateMotion value={`${date}-${JSON.stringify(filters)}`}>
        <Label accessibilityLiveRegion="polite" size={12} muted>
          {entries.length} {entries.length === 1 ? "result" : "results"} for
          this date
        </Label>
      </StateMotion>
      {entries.length ? (
        entries.map((c) => (
          <MotionView layout key={c.id}>
            <StatusChip status={c.status} />
            <TrackingRow
              commitment={c}
              date={date}
              onPress={() =>
                canLog(c, date, now)
                  ? setSelection({ commitment: c, date })
                  : router.push({
                      pathname: "/commitment/[id]",
                      params: { id: c.id },
                    })
              }
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Details for ${c.name}`}
              onPress={() =>
                router.push({
                  pathname: "/commitment/[id]",
                  params: { id: c.id },
                })
              }
              style={{ padding: 8, alignSelf: "flex-end" }}
            >
              <Label size={11} muted>
                View commitment →
              </Label>
            </Pressable>
          </MotionView>
        ))
      ) : (
        <Label size={13} muted>
          {activeFilters
            ? "No results match your filters for this date."
            : "No commitments scheduled for this date."}
        </Label>
      )}
      <SectionLabel>Past attempts</SectionLabel>
      {!!activeFilters && (
        <Label muted size={12}>
          Path and attempt status filters also apply below. Daily result filters
          apply to the selected date above.
        </Label>
      )}
      {past.map((c) => (
        <CommitmentCard key={c.id} commitment={c} />
      ))}
      {!past.length && (
        <Label size={13} muted>
          {activeFilters
            ? "No past attempts match your filters."
            : "Your completed and broken attempts will stay here."}
        </Label>
      )}
      <LogModal selection={selection} onClose={() => setSelection(null)} />
      <ModalCard
        visible={filterOpen}
        title="Filter history"
        onClose={() => setFilterOpen(false)}
      >
        <SectionLabel>Result for selected date</SectionLabel>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {(Object.keys(historyResultLabels) as HistoryResult[]).map(
            (value) => (
              <FilterChip
                key={value}
                label={historyResultLabels[value]}
                selected={draftFilters.result === value}
                onPress={() =>
                  setDraftFilters((f) => ({ ...f, result: value }))
                }
              />
            ),
          )}
        </View>
        <SectionLabel>Path</SectionLabel>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {(["all", "build", "quit"] as const).map((value) => (
            <FilterChip
              key={value}
              label={
                value === "all"
                  ? "Both paths"
                  : value === "build"
                    ? "Build"
                    : "Quit"
              }
              selected={draftFilters.path === value}
              onPress={() => setDraftFilters((f) => ({ ...f, path: value }))}
            />
          ))}
        </View>
        <SectionLabel>Attempt status</SectionLabel>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {(["all", "completed", "broken"] as const).map((value) => (
            <FilterChip
              key={value}
              label={
                value === "all"
                  ? "All attempts"
                  : value === "completed"
                    ? "Completed attempts"
                    : "Broken attempts"
              }
              selected={draftFilters.status === value}
              onPress={() => setDraftFilters((f) => ({ ...f, status: value }))}
            />
          ))}
        </View>
        <Button
          title="APPLY FILTERS"
          onPress={() => {
            setFilters(draftFilters);
            setFilterOpen(false);
          }}
        />
        <Button
          light
          title="RESET FILTERS"
          onPress={() => setDraftFilters(defaultHistoryFilters)}
        />
      </ModalCard>
    </Screen>
  );
}
