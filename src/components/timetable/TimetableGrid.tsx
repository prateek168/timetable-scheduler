"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ScheduleEntry, TimeSlot } from "@/lib/timetable/types";

interface TimetableGridProps {
  days: string[];
  timeSlots: TimeSlot[];
  schedule: ScheduleEntry[] | null;
  filterType: "room" | "teacher";
  selectedFilter: string;
}

export function TimetableGrid({
  days,
  timeSlots,
  schedule,
  filterType,
  selectedFilter,
}: TimetableGridProps) {
  const getCell = (day: string, time: string): ScheduleEntry | null => {
    if (!schedule) return null;
    return (
      schedule.find(
        (s) =>
          s.day === day &&
          s.time === time &&
          (filterType === "room"
            ? String(s.room_id) === String(selectedFilter)
            : s.teacher === selectedFilter),
      ) ?? null
    );
  };

  return (
    <Card className="overflow-hidden border-border">
      <CardContent className="p-0">
        <div className="w-full overflow-auto max-h-[min(72vh,900px)] min-h-[420px]">
          <Table className="min-w-[720px] w-full border-collapse">
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50 border-b">
                <TableHead className="sticky left-0 z-20 bg-muted/95 backdrop-blur-sm w-[100px] min-w-[100px] h-14 font-semibold border-r shadow-[4px_0_12px_-4px_rgba(0,0,0,0.08)]">
                  Day / Time
                </TableHead>
                {timeSlots.map((slot) => (
                  <TableHead
                    key={`${slot.start}-${slot.end}`}
                    className="text-center align-middle min-w-[130px] max-w-[200px] h-14 px-1 border-border/60 border-x font-semibold"
                  >
                    <div className="flex flex-col items-center gap-0.5 leading-tight">
                      <span className="text-xs tabular-nums">
                        {slot.start}
                      </span>
                      <span className="text-[10px] text-muted-foreground">–</span>
                      <span className="text-xs tabular-nums">{slot.end}</span>
                      {slot.isLunch && (
                        <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0">
                          Lunch
                        </Badge>
                      )}
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {days.map((day) => (
                <TableRow key={day} className="border-border/60">
                  <TableCell className="sticky left-0 z-10 bg-card font-semibold text-center border-r shadow-[4px_0_12px_-4px_rgba(0,0,0,0.06)] min-h-[72px] py-3">
                    <span className="sm:hidden">{day.slice(0, 3)}</span>
                    <span className="hidden sm:inline">{day}</span>
                  </TableCell>
                  {timeSlots.map((slot) => {
                    const timeStr = `${slot.start} - ${slot.end}`;
                    if (slot.isLunch) {
                      return (
                        <TableCell
                          key={`${day}-${timeStr}-lunch`}
                          className="text-center align-middle bg-muted/25 text-muted-foreground text-sm border-border/40 border-x min-h-[72px]"
                        >
                          —
                        </TableCell>
                      );
                    }
                    const cell = getCell(day, timeStr);
                    return (
                      <TableCell
                        key={`${day}-${timeStr}`}
                        className="align-middle p-1.5 border-border/40 border-x min-h-[72px] max-w-[200px]"
                      >
                        {cell ? (
                          <div className="rounded-lg border border-border bg-secondary/40 px-2 py-2 space-y-1 text-left">
                            <p className="font-semibold text-xs leading-snug line-clamp-2">
                              {cell.subject}
                            </p>
                            {cell.class_section ? (
                              <p className="text-[10px] font-mono text-muted-foreground">
                                {cell.class_section}
                              </p>
                            ) : null}
                            <p className="text-[11px] text-muted-foreground">
                              {filterType === "room" ? cell.teacher : `Room ${cell.room_id}`}
                            </p>
                          </div>
                        ) : (
                          <span className="flex items-center justify-center text-muted-foreground/25 text-sm">
                            —
                          </span>
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
