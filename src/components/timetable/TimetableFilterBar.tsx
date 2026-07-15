"use client";

import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
interface Opt {
  id: string;
  label: string;
}

interface Props {
  filterType: "room" | "teacher";
  onFilterTypeChange: (v: "room" | "teacher") => void;
  selectedFilter: string;
  onSelectedFilterChange: (v: string) => void;
  filterOptions: Opt[];
}

export function TimetableFilterBar({
  filterType,
  onFilterTypeChange,
  selectedFilter,
  onSelectedFilterChange,
  filterOptions,
}: Props) {
  return (
    <Card size="sm">
      <CardContent className="py-3 px-4 flex flex-wrap items-center gap-3 md:gap-4">
        <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">View by</span>
        <Select
          value={filterType}
          onValueChange={(val) => {
            if (val !== "room" && val !== "teacher") return;
            onFilterTypeChange(val);
          }}
        >
          <SelectTrigger className="w-[160px] min-w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="room">Room</SelectItem>
            <SelectItem value="teacher">Teacher</SelectItem>
          </SelectContent>
        </Select>

        <Select
          key={filterType}
          value={selectedFilter}
          onValueChange={(v) => {
            if (v != null && v !== "") onSelectedFilterChange(v);
          }}
        >
          <SelectTrigger className="min-w-[220px] max-w-[320px] font-medium w-[min(100%,320px)]">
            <SelectValue placeholder="Select…" />
          </SelectTrigger>
          <SelectContent>
            {filterOptions.map((opt) => (
              <SelectItem key={opt.id} value={opt.id}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardContent>
    </Card>
  );
}
