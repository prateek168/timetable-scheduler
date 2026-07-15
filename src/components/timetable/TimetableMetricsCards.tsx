"use client";

import { Card, CardContent } from "@/components/ui/card";
import type { ScheduleMetrics } from "@/lib/timetable/types";

interface Props {
  metrics: ScheduleMetrics;
}

export function TimetableMetricsCards({ metrics }: Props) {
  const hardPct =
    metrics.hard_conflicts === 0
      ? "100%"
      : `${Math.max(0, 100 - metrics.hard_conflicts * 5)}%`;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
      <Card size="sm">
        <CardContent className="pt-4 pb-4 px-4">
          <p className="text-2xl font-bold">{hardPct}</p>
          <p className="text-xs text-muted-foreground">Hard constraints</p>
        </CardContent>
      </Card>
      <Card size="sm">
        <CardContent className="pt-4 pb-4 px-4">
          <p className="text-2xl font-bold">{metrics.total_classes}</p>
          <p className="text-xs text-muted-foreground">Classes scheduled</p>
        </CardContent>
      </Card>
      <Card size="sm">
        <CardContent className="pt-4 pb-4 px-4">
          <p className="text-2xl font-bold">{metrics.total_rooms_used}</p>
          <p className="text-xs text-muted-foreground">Rooms used</p>
        </CardContent>
      </Card>
      <Card size="sm">
        <CardContent className="pt-4 pb-4 px-4">
          <p className="text-2xl font-bold">{metrics.total_teachers}</p>
          <p className="text-xs text-muted-foreground">Teachers</p>
        </CardContent>
      </Card>
    </div>
  );
}
