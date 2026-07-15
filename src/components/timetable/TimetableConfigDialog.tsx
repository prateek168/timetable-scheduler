"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { InstitutionData, TimeSlot } from "@/lib/timetable/types";
import { Check, Loader2, Minus, Plus, Settings2, Zap } from "lucide-react";
import { WEEKDAY_POOL } from "@/lib/timetable/timeSlots";

interface TimetableConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: InstitutionData | null;
  numClassrooms: number;
  onNumClassroomsChange: (n: number) => void;
  startHour: number;
  onStartHourChange: (h: number) => void;
  endHour: number;
  onEndHourChange: (h: number) => void;
  lunchStartHour: number;
  onLunchStartHourChange: (h: number) => void;
  lunchEndHour: number;
  onLunchEndHourChange: (h: number) => void;
  timeSlots: TimeSlot[];
  days: string[];
  onAddDay: () => void;
  onRemoveDay: () => void;
  onAddPeriod: () => void;
  onRemovePeriod: () => void;
  allTeachers: string[];
  selectedTeachers: string[];
  onToggleTeacher: (teacher: string) => void;
  onSelectAllTeachers: () => void;
  onClearTeachers: () => void;
  onGenerate: () => void;
  isGenerating: boolean;
}

export function TimetableConfigDialog({
  open,
  onOpenChange,
  data,
  numClassrooms,
  onNumClassroomsChange,
  startHour,
  onStartHourChange,
  endHour,
  onEndHourChange,
  lunchStartHour,
  onLunchStartHourChange,
  lunchEndHour,
  onLunchEndHourChange,
  timeSlots,
  days,
  onAddDay,
  onRemoveDay,
  onAddPeriod,
  onRemovePeriod,
  allTeachers,
  selectedTeachers,
  onToggleTeacher,
  onSelectAllTeachers,
  onClearTeachers,
  onGenerate,
  isGenerating,
}: TimetableConfigDialogProps) {
  const canAddDay = days.length < WEEKDAY_POOL.length;
  const canRemoveDay = days.length > 1;
  const maxRooms = data?.rooms?.length ?? 12;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[min(100vw-1.5rem,56rem)] max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            Timetable configuration
          </DialogTitle>
          <DialogDescription>
            Set classrooms, schedule grid (days as rows, periods as columns), lunch window, and teachers
            before generating.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <Label className="text-base font-semibold">Number of classrooms</Label>
            <Input
              type="number"
              min={1}
              max={maxRooms}
              value={numClassrooms}
              onChange={(e) =>
                onNumClassroomsChange(Math.max(1, parseInt(e.target.value, 10) || 1))
              }
            />
            <p className="text-xs text-muted-foreground">Available rooms: {maxRooms}</p>
          </div>

          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-2 flex-1 min-w-[140px]">
              <Label className="font-semibold">Weekdays in grid</Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  disabled={!canRemoveDay}
                  onClick={onRemoveDay}
                  aria-label="Remove last day"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="text-sm tabular-nums font-medium px-2">{days.length} days</span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  disabled={!canAddDay}
                  onClick={onAddDay}
                  aria-label="Add next day"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                {days.join(", ")}
              </p>
            </div>

            <div className="space-y-2 flex-1 min-w-[140px]">
              <Label className="font-semibold">Hourly periods (day span)</Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  onClick={onRemovePeriod}
                  aria-label="Remove one hour from day end"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="text-sm tabular-nums font-medium px-2">
                  {String(startHour).padStart(2, "0")}:00 – {String(endHour).padStart(2, "0")}:00
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  onClick={onAddPeriod}
                  aria-label="Add one hour to day end"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Columns follow full hourly slots including lunch.</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="font-semibold">Day start</Label>
              <Select
                value={String(startHour)}
                onValueChange={(v) => {
                  const n = parseInt(String(v ?? ""), 10);
                  if (!Number.isNaN(n)) onStartHourChange(n);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 8 }, (_, i) => i + 7).map((h) => (
                    <SelectItem key={h} value={String(h)}>
                      {`${String(h).padStart(2, "0")}:00`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">Day end</Label>
              <Select
                value={String(endHour)}
                onValueChange={(v) => {
                  const n = parseInt(String(v ?? ""), 10);
                  if (!Number.isNaN(n)) onEndHourChange(n);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 10 }, (_, i) => i + 14).map((h) => (
                    <SelectItem key={h} value={String(h)}>
                      {`${String(h).padStart(2, "0")}:00`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="font-semibold">Lunch start</Label>
              <Select
                value={String(lunchStartHour)}
                onValueChange={(v) => {
                  const n = parseInt(String(v ?? ""), 10);
                  if (!Number.isNaN(n)) onLunchStartHourChange(n);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 8 }, (_, i) => i + 11).map((h) => (
                    <SelectItem key={h} value={String(h)}>
                      {`${String(h).padStart(2, "0")}:00`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">Lunch end</Label>
              <Select
                value={String(lunchEndHour)}
                onValueChange={(v) => {
                  const n = parseInt(String(v ?? ""), 10);
                  if (!Number.isNaN(n)) onLunchEndHourChange(n);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 8 }, (_, i) => i + 12).map((h) => (
                    <SelectItem key={h} value={String(h)}>
                      {`${String(h).padStart(2, "0")}:00`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="font-semibold">Slot preview</Label>
            <div className="rounded-xl border overflow-hidden ring-1 ring-border">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {timeSlots.map((slot, i) => (
                    <TableRow key={i} className={slot.isLunch ? "bg-muted/30" : ""}>
                      <TableCell className="font-mono text-sm">{i + 1}</TableCell>
                      <TableCell>
                        {slot.start} – {slot.end}
                      </TableCell>
                      <TableCell className="text-right">
                        {slot.isLunch ? (
                          <Badge variant="secondary">Lunch</Badge>
                        ) : (
                          <Badge variant="outline">Class</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label className="font-semibold">Teachers</Label>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" type="button" onClick={onSelectAllTeachers}>
                  Select all
                </Button>
                <Button variant="ghost" size="sm" type="button" onClick={onClearTeachers}>
                  Clear
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-2 rounded-xl border bg-muted/20 ring-1 ring-border">
              {allTeachers.map((teacher) => {
                const selected = selectedTeachers.includes(teacher);
                return (
                  <Badge
                    key={teacher}
                    variant={selected ? "default" : "outline"}
                    className="cursor-pointer transition-opacity hover:opacity-90"
                    onClick={() => onToggleTeacher(teacher)}
                  >
                    {selected ? <Check className="h-3 w-3 mr-1" /> : null}
                    {teacher}
                  </Badge>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              {selectedTeachers.length} of {allTeachers.length} selected
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            type="button"
            onClick={onGenerate}
            disabled={isGenerating || selectedTeachers.length === 0 || !data}
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <Zap className="mr-2 h-4 w-4" />
                Generate timetable
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
