"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageLoader } from "@/components/ui/page-loader";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import {
  ShieldCheck,
  Users,
  DoorOpen,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  BarChart3,
  Info,
  ListChecks,
} from "lucide-react";
import Link from "next/link";

export default function AnalyticsPage() {
  const [schedule, setSchedule] = useState<any>(null);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        let sched: unknown = null;
        const stored =
          typeof window !== "undefined" ? sessionStorage.getItem("lastSchedule") : null;
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            if (parsed?.schedule?.length) sched = parsed.schedule;
          } catch {
            /* ignore */
          }
        }
        if (!sched) {
          const res = await fetch("/api/timetable/latest");
          if (res.ok) {
            const j = await res.json();
            if (j?.schedule?.length) {
              sched = j.schedule;
              sessionStorage.setItem(
                "lastSchedule",
                JSON.stringify({ schedule: j.schedule, metrics: j.metrics }),
              );
            }
          }
        }
        if (!cancelled && sched) setSchedule(sched);

        const dr = await fetch("/api/data");
        if (dr.ok && !cancelled) setData(await dr.json());
      } catch {
        /* ignore */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const analytics = useMemo(() => {
    if (!schedule || schedule.length === 0) return null;

    const teacherTimeMap: Record<string, string[]> = {};
    const roomTimeMap: Record<string, string[]> = {};
    let teacherConflicts = 0;
    let roomConflicts = 0;

    schedule.forEach((s: any) => {
      const timeKey = `${s.day}_${s.time}`;
      const tKey = s.teacher;
      if (!teacherTimeMap[tKey]) teacherTimeMap[tKey] = [];
      if (teacherTimeMap[tKey].includes(timeKey)) teacherConflicts++;
      else teacherTimeMap[tKey].push(timeKey);

      const rKey = s.room_id;
      if (!roomTimeMap[rKey]) roomTimeMap[rKey] = [];
      if (roomTimeMap[rKey].includes(timeKey)) roomConflicts++;
      else roomTimeMap[rKey].push(timeKey);
    });

    const totalHardConstraints = schedule.length * 2;
    const hardViolations = teacherConflicts + roomConflicts;
    const hardSatisfied = totalHardConstraints - hardViolations;
    const hardPct = Math.round((hardSatisfied / totalHardConstraints) * 100);

    const teacherWorkload: Record<string, number> = {};
    schedule.forEach((s: any) => {
      teacherWorkload[s.teacher] = (teacherWorkload[s.teacher] || 0) + 1;
    });
    const workloadValues = Object.values(teacherWorkload);
    const avgWorkload = workloadValues.reduce((a, b) => a + b, 0) / workloadValues.length;
    const workloadVariance =
      workloadValues.reduce((sum, v) => sum + Math.pow(v - avgWorkload, 2), 0) / workloadValues.length;
    const workloadStd = Math.sqrt(workloadVariance);
    const workloadBalanceScore = Math.max(0, Math.round(100 - workloadStd * 10));

    const uniqueRooms = Array.from(new Set(schedule.map((s: any) => s.room_id)));
    const uniqueSlots = Array.from(new Set(schedule.map((s: any) => `${s.day}_${s.time}`)));
    const totalPossibleSlots = uniqueRooms.length * uniqueSlots.length;
    const utilization =
      totalPossibleSlots > 0 ? Math.round((schedule.length / totalPossibleSlots) * 100) : 0;

    const dayDistribution: Record<string, number> = {};
    schedule.forEach((s: any) => {
      dayDistribution[s.day] = (dayDistribution[s.day] || 0) + 1;
    });
    const dayValues = Object.values(dayDistribution);
    const avgDay = dayValues.reduce((a, b) => a + b, 0) / dayValues.length;
    const dayVariance = dayValues.reduce((sum, v) => sum + Math.pow(v - avgDay, 2), 0) / dayValues.length;
    const daySpreadScore = Math.max(0, Math.round(100 - Math.sqrt(dayVariance) * 5));

    const overallSoftScore = Math.round((workloadBalanceScore + utilization + daySpreadScore) / 3);

    const workloadChartData = Object.entries(teacherWorkload)
      .map(([name, classes]) => ({ name, classes }))
      .sort((a, b) => b.classes - a.classes);

    const dayChartData = Object.entries(dayDistribution).map(([day, count]) => ({
      day: day.substring(0, 3),
      classes: count,
    }));

    const roomUtilData = uniqueRooms.map((roomId) => {
      const roomClasses = schedule.filter((s: any) => s.room_id === roomId).length;
      return {
        room: roomId as string,
        used: roomClasses,
        total: uniqueSlots.length,
        pct: Math.round((roomClasses / uniqueSlots.length) * 100),
      };
    });

    const teacherOk = teacherConflicts === 0;
    const roomOk = roomConflicts === 0;
    const softOk = overallSoftScore >= 60;

    return {
      hardPct,
      teacherConflicts,
      roomConflicts,
      hardViolations,
      overallSoftScore,
      workloadBalanceScore,
      utilization,
      daySpreadScore,
      workloadChartData,
      dayChartData,
      roomUtilData,
      totalClasses: schedule.length,
      uniqueTeachers: Object.keys(teacherWorkload).length,
      uniqueRooms: uniqueRooms.length,
      teacherOk,
      roomOk,
      softOk,
    };
  }, [schedule]);

  if (loading) {
    return (
      <div className="container py-8">
        <PageLoader label="Loading analytics…" />
      </div>
    );
  }

  if (!schedule) {
    return (
      <div className="container py-16 text-center space-y-4">
        <BarChart3 className="h-16 w-16 text-muted-foreground mx-auto" />
        <h2 className="text-2xl font-bold">No schedule to analyze</h2>
        <p className="text-muted-foreground max-w-md mx-auto">
          Generate a timetable first (or open Analytics again after a successful run). Data is loaded from
          your browser session and, when available, the latest saved run in the database.
        </p>
        <Link href="/timetable">
          <Button className="mt-4">Go to timetable</Button>
        </Link>
      </div>
    );
  }

  if (!analytics) return null;

  return (
    <div className="container py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Schedule analytics</h1>
        <p className="text-muted-foreground mt-1">
          What the genetic algorithm is enforcing vs what is only “nice to have”.
        </p>
      </div>

      <Card className="border-primary/20 bg-muted/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Info className="h-4 w-4" />
            How to read this page
          </CardTitle>
          <CardDescription className="text-foreground/90 leading-relaxed">
            <strong>Hard rules</strong> must never break: a teacher or room in two places at the same time.
            If those counts are zero, the timetable is <strong>valid for use</strong>.{" "}
            <strong>Soft goals</strong> (balanced workload, spread across days, room usage) are scored in
            percentages—they describe quality, not legality.
          </CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ListChecks className="h-4 w-4" />
            At a glance — followed vs not
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <div
            className={`rounded-lg border p-4 ${analytics.teacherOk ? "border-green-500/40 bg-green-500/5" : "border-destructive/40 bg-destructive/5"}`}
          >
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Teacher clashes
            </p>
            <p className="mt-1 text-lg font-semibold flex items-center gap-2">
              {analytics.teacherOk ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-600" /> Followed
                </>
              ) : (
                <>
                  <AlertTriangle className="h-5 w-5 text-destructive" /> Not satisfied
                </>
              )}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {analytics.teacherOk
                ? "No instructor is double-booked in the same period."
                : `${analytics.teacherConflicts} overlapping assignment(s) detected.`}
            </p>
          </div>
          <div
            className={`rounded-lg border p-4 ${analytics.roomOk ? "border-green-500/40 bg-green-500/5" : "border-destructive/40 bg-destructive/5"}`}
          >
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Room clashes</p>
            <p className="mt-1 text-lg font-semibold flex items-center gap-2">
              {analytics.roomOk ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-600" /> Followed
                </>
              ) : (
                <>
                  <AlertTriangle className="h-5 w-5 text-destructive" /> Not satisfied
                </>
              )}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {analytics.roomOk
                ? "Each room has at most one class per period."
                : `${analytics.roomConflicts} room double-booking(s) detected.`}
            </p>
          </div>
          <div
            className={`rounded-lg border p-4 ${analytics.softOk ? "border-primary/30 bg-primary/5" : "border-amber-500/40 bg-amber-500/5"}`}
          >
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Soft quality
            </p>
            <p className="mt-1 text-lg font-semibold flex items-center gap-2">
              {analytics.softOk ? (
                <>
                  <TrendingUp className="h-5 w-5" /> Good enough
                </>
              ) : (
                <>
                  <AlertTriangle className="h-5 w-5 text-amber-600" /> Could improve
                </>
              )}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              Combined soft score {analytics.overallSoftScore}%. Regenerate to try a better balance.
            </p>
          </div>
        </CardContent>
      </Card>

      {data && (
        <p className="text-sm text-muted-foreground">
          Institution snapshot: {data.courses?.length ?? 0} courses, {data.rooms?.length ?? 0} rooms in
          source data.
        </p>
      )}

      <div className="space-y-4">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          Hard constraints (must pass)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card
            className={
              analytics.hardPct === 100
                ? "border-green-500/30 bg-green-500/5"
                : "border-destructive/30 bg-destructive/5"
            }
          >
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                {analytics.hardPct === 100 ? (
                  <CheckCircle2 className="h-10 w-10 text-green-500" />
                ) : (
                  <AlertTriangle className="h-10 w-10 text-destructive" />
                )}
                <div>
                  <p className="text-4xl font-extrabold">{analytics.hardPct}%</p>
                  <p className="text-sm text-muted-foreground">Hard-rule satisfaction</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6 flex items-center gap-4">
              <Users className="h-8 w-8 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{analytics.teacherConflicts}</p>
                <p className="text-sm text-muted-foreground">Teacher conflicts</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6 flex items-center gap-4">
              <DoorOpen className="h-8 w-8 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{analytics.roomConflicts}</p>
                <p className="text-sm text-muted-foreground">Room conflicts</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Rule checklist</CardTitle>
            <CardDescription>Explicit pass/fail for each rule type.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rule</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Violations</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">No teacher double-booking</TableCell>
                  <TableCell>
                    <Badge>Hard</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {analytics.teacherConflicts === 0 ? (
                      <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/30">
                        Pass
                      </Badge>
                    ) : (
                      <Badge variant="destructive">Fail</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">{analytics.teacherConflicts}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">No room double-booking</TableCell>
                  <TableCell>
                    <Badge>Hard</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {analytics.roomConflicts === 0 ? (
                      <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/30">
                        Pass
                      </Badge>
                    ) : (
                      <Badge variant="destructive">Fail</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">{analytics.roomConflicts}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Balanced teacher workloads</TableCell>
                  <TableCell>
                    <Badge variant="secondary">Soft</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant="outline"
                      className={
                        analytics.workloadBalanceScore >= 70
                          ? "bg-green-500/10 text-green-600 border-green-500/30"
                          : "bg-amber-500/10 text-amber-700 border-amber-500/30"
                      }
                    >
                      {analytics.workloadBalanceScore}% target
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">—</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Even day distribution</TableCell>
                  <TableCell>
                    <Badge variant="secondary">Soft</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant="outline"
                      className={
                        analytics.daySpreadScore >= 70
                          ? "bg-green-500/10 text-green-600 border-green-500/30"
                          : "bg-amber-500/10 text-amber-700 border-amber-500/30"
                      }
                    >
                      {analytics.daySpreadScore}%
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">—</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Room utilization</TableCell>
                  <TableCell>
                    <Badge variant="secondary">Soft</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30">
                      {analytics.utilization}%
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">—</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          Soft goals (quality)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <p className="text-4xl font-extrabold text-primary">{analytics.overallSoftScore}%</p>
              <p className="text-sm text-muted-foreground mt-1">Overall soft score</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-4xl font-extrabold">{analytics.workloadBalanceScore}%</p>
              <p className="text-sm text-muted-foreground mt-1">Workload balance</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-4xl font-extrabold">{analytics.daySpreadScore}%</p>
              <p className="text-sm text-muted-foreground mt-1">Day spread</p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Teacher workload</CardTitle>
            <CardDescription>Classes per instructor in this schedule.</CardDescription>
          </CardHeader>
          <CardContent className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.workloadChartData} margin={{ top: 10, right: 20, left: 0, bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" />
                <XAxis dataKey="name" className="text-xs" angle={-45} textAnchor="end" height={80} />
                <YAxis className="text-xs" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    color: "hsl(var(--card-foreground))",
                  }}
                />
                <Bar dataKey="classes" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={50} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Classes per day</CardTitle>
            <CardDescription>How teaching is spread across weekdays.</CardDescription>
          </CardHeader>
          <CardContent className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.dayChartData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" />
                <XAxis dataKey="day" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    color: "hsl(var(--card-foreground))",
                  }}
                />
                <Bar dataKey="classes" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} maxBarSize={60} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Room utilization</CardTitle>
          <CardDescription>Share of periods used in each room.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {analytics.roomUtilData.map((room: any) => (
              <div key={room.room} className="flex items-center gap-4">
                <span className="w-20 text-sm font-medium truncate">{room.room}</span>
                <div className="flex-1 h-6 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{ width: `${room.pct}%` }}
                  />
                </div>
                <span className="w-24 text-sm text-right font-mono tabular-nums">
                  {room.used}/{room.total} ({room.pct}%)
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
