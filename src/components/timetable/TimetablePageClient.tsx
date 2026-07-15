"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageLoader, InlineGeneratingBar } from "@/components/ui/page-loader";
import { TimetableConfigDialog } from "@/components/timetable/TimetableConfigDialog";
import { TimetableFilterBar } from "@/components/timetable/TimetableFilterBar";
import { TimetableMetricsCards } from "@/components/timetable/TimetableMetricsCards";
import { postSchedule, fetchInstitutionData } from "@/lib/timetable/api";
import { buildTimetableConfig } from "@/lib/timetable/buildConfig";
import type {
  InstitutionData,
  ScheduleEntry,
  ScheduleMetrics,
  TimeSlot,
} from "@/lib/timetable/types";
import { defaultDays, generateTimeSlots, WEEKDAY_POOL } from "@/lib/timetable/timeSlots";
import { BarChart3, Clock, Settings2, Zap } from "lucide-react";

const TimetableGrid = dynamic(
  () =>
    import("@/components/timetable/TimetableGrid").then((m) => ({
      default: m.TimetableGrid,
    })),
  {
    loading: () => (
      <div className="rounded-xl border border-border bg-card ring-1 ring-border min-h-[420px] animate-pulse" />
    ),
    ssr: false,
  },
);

type LatestPayload = {
  schedule: ScheduleEntry[] | null;
  metrics: ScheduleMetrics | null;
  gridConfig: {
    days: string[];
    slots: TimeSlot[];
    numClassrooms: number;
    startHour: number;
    endHour: number;
    lunchStartHour: number;
    lunchEndHour: number;
    selectedTeachers: string[];
  } | null;
};

export default function TimetablePageClient() {
  const [data, setData] = useState<InstitutionData | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [schedule, setSchedule] = useState<ScheduleEntry[] | null>(null);
  const [metrics, setMetrics] = useState<ScheduleMetrics | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [filterType, setFilterType] = useState<"room" | "teacher">("room");
  const [selectedFilter, setSelectedFilter] = useState("");

  const [numClassrooms, setNumClassrooms] = useState(3);
  const [startHour, setStartHour] = useState(10);
  const [endHour, setEndHour] = useState(18);
  const [lunchStartHour, setLunchStartHour] = useState(13);
  const [lunchEndHour, setLunchEndHour] = useState(14);
  const [days, setDays] = useState<string[]>(() => defaultDays());
  const [gridDays, setGridDays] = useState<string[]>(() => defaultDays());
  const [gridSlots, setGridSlots] = useState<TimeSlot[]>(() =>
    generateTimeSlots(10, 18, 13, 14),
  );
  const [selectedTeachers, setSelectedTeachers] = useState<string[]>([]);
  const [allTeachers, setAllTeachers] = useState<string[]>([]);

  const timeSlots = useMemo(
    () => generateTimeSlots(startHour, endHour, lunchStartHour, lunchEndHour),
    [startHour, endHour, lunchStartHour, lunchEndHour],
  );

  const usedRooms = useMemo(() => {
    if (!data) return [];
    return data.rooms.slice(0, numClassrooms);
  }, [data, numClassrooms]);

  const applyScheduleResult = useCallback(
    (
      nextSchedule: ScheduleEntry[],
      nextMetrics: ScheduleMetrics,
      roomsForFilter: { id: string }[],
      scheduleDays: string[],
      scheduleSlots: TimeSlot[],
    ) => {
      setSchedule(nextSchedule);
      setMetrics(nextMetrics);
      setGridDays([...scheduleDays]);
      setGridSlots([...scheduleSlots]);
      sessionStorage.setItem(
        "lastSchedule",
        JSON.stringify({ schedule: nextSchedule, metrics: nextMetrics }),
      );
      if (roomsForFilter.length > 0) {
        setSelectedFilter(String(roomsForFilter[0].id));
        setFilterType("room");
      }
    },
    [],
  );

  const hydrateFromLatest = useCallback(
    (d: InstitutionData, latest: LatestPayload) => {
      if (!latest.schedule?.length || !latest.gridConfig) return;
      const gc = latest.gridConfig;
      setNumClassrooms(gc.numClassrooms);
      setStartHour(gc.startHour);
      setEndHour(gc.endHour);
      setLunchStartHour(gc.lunchStartHour);
      setLunchEndHour(gc.lunchEndHour);
      setDays([...gc.days]);
      setSelectedTeachers(
        gc.selectedTeachers?.length
          ? [...gc.selectedTeachers]
          : Array.from(new Set(d.courses.map((c) => c.teacher))),
      );
      const roomsForFilter = d.rooms.slice(0, gc.numClassrooms);
      applyScheduleResult(
        latest.schedule,
        latest.metrics ?? {
          hard_conflicts: 0,
          fitness_score: 0,
          total_classes: latest.schedule.length,
          total_rooms_used: 0,
          total_teachers: 0,
        },
        roomsForFilter,
        gc.days,
        gc.slots,
      );
    },
    [applyScheduleResult],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setDataLoading(true);
      try {
        const d = await fetchInstitutionData();
        if (cancelled) return;
        setData(d);
        const teachers = Array.from(new Set(d.courses.map((c) => c.teacher)));
        setAllTeachers(teachers);
        setSelectedTeachers(teachers);

        const latestRes = await fetch("/api/timetable/latest");
        if (cancelled || !latestRes.ok) return;
        const latest = (await latestRes.json()) as LatestPayload;
        if (latest?.schedule?.length && latest.gridConfig) {
          hydrateFromLatest(d, latest);
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrateFromLatest]);

  const handleGenerate = useCallback(
    async (closeDialog = true) => {
      if (!data) return;
      if (closeDialog) setConfigOpen(false);
      setIsGenerating(true);
      const config = buildTimetableConfig(data, {
        numClassrooms,
        selectedTeachers,
        days,
        startHour,
        endHour,
        lunchStartHour,
        lunchEndHour,
      });

      try {
        const result = await postSchedule(data, config);
        if (result.error) {
          alert(result.error);
          setSchedule(null);
          setMetrics(null);
          return;
        }
        applyScheduleResult(result.schedule, result.metrics, config.rooms, days, timeSlots);

        const gridConfig = {
          days: [...days],
          slots: timeSlots.map((s) => ({
            start: s.start,
            end: s.end,
            isLunch: s.isLunch,
          })),
          numClassrooms,
          startHour,
          endHour,
          lunchStartHour,
          lunchEndHour,
          selectedTeachers: [...selectedTeachers],
        };

        void fetch("/api/timetable/persist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            schedule: result.schedule,
            metrics: result.metrics,
            gridConfig,
          }),
        }).catch(() => {});
      } catch (error) {
        console.error(error);
        alert("Failed to generate. Check console.");
      } finally {
        setIsGenerating(false);
      }
    },
    [
      data,
      numClassrooms,
      selectedTeachers,
      days,
      startHour,
      endHour,
      lunchStartHour,
      lunchEndHour,
      applyScheduleResult,
      timeSlots,
    ],
  );

  const toggleTeacher = useCallback((teacher: string) => {
    setSelectedTeachers((prev) =>
      prev.includes(teacher) ? prev.filter((t) => t !== teacher) : [...prev, teacher],
    );
  }, []);

  const addDay = useCallback(() => {
    setDays((prev) => {
      const next = WEEKDAY_POOL.find((d) => !prev.includes(d));
      return next ? [...prev, next] : prev;
    });
  }, []);

  const removeDay = useCallback(() => {
    setDays((prev) => (prev.length <= 1 ? prev : prev.slice(0, -1)));
  }, []);

  const addPeriod = useCallback(() => {
    setEndHour((h) => Math.min(h + 1, 21));
  }, []);

  const removePeriod = useCallback(() => {
    setEndHour((h) => Math.max(h - 1, startHour + 2));
  }, [startHour]);

  const teacherNamesInSchedule = useMemo(() => {
    if (!schedule?.length) return allTeachers;
    return Array.from(new Set(schedule.map((s) => s.teacher))).sort();
  }, [schedule, allTeachers]);

  const roomIdsInSchedule = useMemo(() => {
    if (!schedule?.length) return usedRooms.map((r) => r.id);
    return Array.from(new Set(schedule.map((s) => String(s.room_id)))).sort();
  }, [schedule, usedRooms]);

  const filterOptions = useMemo(() => {
    if (filterType === "room") {
      return roomIdsInSchedule.map((id) => ({ id, label: `Room ${id}` }));
    }
    return teacherNamesInSchedule.map((t) => ({ id: t, label: t }));
  }, [filterType, roomIdsInSchedule, teacherNamesInSchedule]);

  const onViewByChange = useCallback(
    (v: "room" | "teacher") => {
      setFilterType(v);
      if (v === "room") {
        const id = roomIdsInSchedule[0];
        if (id) setSelectedFilter(String(id));
      } else {
        const t = teacherNamesInSchedule[0];
        if (t) setSelectedFilter(t);
      }
    },
    [roomIdsInSchedule, teacherNamesInSchedule],
  );

  useEffect(() => {
    const ids = filterOptions.map((o) => o.id);
    if (ids.length === 0) return;
    if (!selectedFilter || !ids.includes(selectedFilter)) {
      setSelectedFilter(ids[0]);
    }
  }, [filterOptions, selectedFilter]);

  if (dataLoading || !data) {
    return (
      <div className="container py-8">
        <PageLoader label="Loading timetable workspace…" />
      </div>
    );
  }

  return (
    <div className="container py-8 space-y-6">
      <TimetableConfigDialog
        open={configOpen}
        onOpenChange={setConfigOpen}
        data={data}
        numClassrooms={numClassrooms}
        onNumClassroomsChange={setNumClassrooms}
        startHour={startHour}
        onStartHourChange={setStartHour}
        endHour={endHour}
        onEndHourChange={setEndHour}
        lunchStartHour={lunchStartHour}
        onLunchStartHourChange={setLunchStartHour}
        lunchEndHour={lunchEndHour}
        onLunchEndHourChange={setLunchEndHour}
        timeSlots={timeSlots}
        days={days}
        onAddDay={addDay}
        onRemoveDay={removeDay}
        onAddPeriod={addPeriod}
        onRemovePeriod={removePeriod}
        allTeachers={allTeachers}
        selectedTeachers={selectedTeachers}
        onToggleTeacher={toggleTeacher}
        onSelectAllTeachers={() => setSelectedTeachers([...allTeachers])}
        onClearTeachers={() => setSelectedTeachers([])}
        onGenerate={() => void handleGenerate(true)}
        isGenerating={isGenerating}
      />

      <div className="flex flex-col lg:flex-row justify-between items-start gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Master timetable</h1>
          <p className="text-muted-foreground mt-1 max-w-xl">
            {schedule
              ? `${schedule.length} classes · ${usedRooms.length} rooms in config · rows = days, columns = periods`
              : "Open Configure, adjust the grid, then generate. Nothing runs until you click Generate."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setConfigOpen(true)}>
            <Settings2 className="mr-2 h-4 w-4" />
            Configure
          </Button>
          {schedule && (
            <Link href="/analytics">
              <Button variant="secondary" type="button">
                <BarChart3 className="mr-2 h-4 w-4" />
                Analyze
              </Button>
            </Link>
          )}
          <Button type="button" onClick={() => void handleGenerate(false)} disabled={isGenerating || !data}>
            <Zap className="mr-2 h-4 w-4" />
            {isGenerating ? "Generating…" : schedule ? "Regenerate" : "Generate timetable"}
          </Button>
        </div>
      </div>

      {isGenerating && (
        <Card>
          <CardContent className="py-16 flex flex-col items-center gap-6">
            <InlineGeneratingBar className="max-w-md w-full" />
          </CardContent>
        </Card>
      )}

      {!schedule && !isGenerating && (
        <Card className="border-dashed border-border">
          <CardContent className="py-16 flex flex-col items-center gap-4 text-center">
            <Clock className="h-12 w-12 text-muted-foreground" />
            <div className="space-y-1">
              <p className="font-semibold text-lg">No timetable loaded</p>
              <p className="text-sm text-muted-foreground max-w-md">
                Use <strong>Configure</strong> to set rooms, days, and periods, then click{" "}
                <strong>Generate timetable</strong>. The last successful run is restored from the database when
                you return.
              </p>
            </div>
            <Button type="button" onClick={() => setConfigOpen(true)}>
              <Settings2 className="mr-2 h-4 w-4" />
              Open configuration
            </Button>
          </CardContent>
        </Card>
      )}

      {schedule && !isGenerating && metrics && (
        <>
          <TimetableMetricsCards metrics={metrics} />
          <TimetableFilterBar
            filterType={filterType}
            onFilterTypeChange={onViewByChange}
            selectedFilter={selectedFilter}
            onSelectedFilterChange={setSelectedFilter}
            filterOptions={filterOptions}
          />
          <TimetableGrid
            days={gridDays}
            timeSlots={gridSlots}
            schedule={schedule}
            filterType={filterType}
            selectedFilter={selectedFilter}
          />
        </>
      )}
    </div>
  );
}
