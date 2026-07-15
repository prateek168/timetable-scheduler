"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/ui/page-loader";
import { Users, BookOpen, RefreshCw, GraduationCap } from "lucide-react";

type Subject = {
  code: string;
  name: string;
  series: string | null;
  stream: string | null;
  category: string | null;
};

type Assignment = {
  periodsPerWeek: number;
  subject: Subject;
};

type Section = {
  id: string;
  sectionCode: string;
  studentCount: number;
  coordinatorName: string | null;
  assignments: Assignment[];
};

export default function ClasswiseDataPage() {
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/classwise-data");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to load");
        setSections([]);
        return;
      }
      setSections(data.sections ?? []);
    } catch {
      setError("Network error");
      setSections([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSync = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await fetch("/api/classwise-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSyncMsg(data.error ?? "Sync failed");
        return;
      }
      setSyncMsg(`Synced: ${data.subjects} subjects, ${data.sections} classes, ${data.links} links.`);
      await load();
    } catch {
      setSyncMsg("Sync request failed");
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-8">
        <PageLoader label="Loading class & subject catalog…" />
      </div>
    );
  }

  return (
    <div className="container py-8 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <GraduationCap className="h-8 w-8" />
            Class-wise data
          </h1>
          <p className="text-muted-foreground mt-1 max-w-2xl">
            Each card is a class section (batch). Subjects show catalog codes (K/B + stream + number, e.g.{" "}
            <span className="font-mono">KCS42</span>, <span className="font-mono">BOE17</span>) and weekly
            periods. Data lives in Neon via Prisma.
          </p>
        </div>
        <Button type="button" onClick={() => void handleSync()} disabled={syncing}>
          <RefreshCw className={`mr-2 h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Syncing…" : "Sync from institution data"}
        </Button>
      </div>

      {error && (
        <Card className="border-destructive/50">
          <CardContent className="pt-6 text-sm text-destructive">{error}</CardContent>
        </Card>
      )}

      {syncMsg && !error && (
        <p className="text-sm text-muted-foreground">{syncMsg}</p>
      )}

      {sections.length === 0 && !error && (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-muted-foreground">
            <p>No class rows yet. Click &quot;Sync from institution data&quot; to import from courses in the database.</p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {sections.map((sec) => (
          <Card key={sec.id} className="overflow-hidden">
            <CardHeader className="border-b bg-muted/30">
              <CardTitle className="font-mono text-lg">{sec.sectionCode}</CardTitle>
              <CardDescription className="flex flex-wrap gap-3 pt-1">
                <span className="inline-flex items-center gap-1 text-foreground">
                  <Users className="h-3.5 w-3.5" />
                  {sec.studentCount} students
                </span>
                {sec.coordinatorName && (
                  <span>
                    Coordinator: <strong>{sec.coordinatorName}</strong>
                  </span>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 max-h-[320px] overflow-y-auto">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                <BookOpen className="h-3.5 w-3.5" />
                Subjects ({sec.assignments.length})
              </div>
              <ul className="space-y-2">
                {sec.assignments.map((a) => (
                  <li
                    key={`${sec.id}-${a.subject.code}`}
                    className="rounded-lg border border-border px-3 py-2 text-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium leading-snug">{a.subject.name}</span>
                      <Badge variant="outline" className="shrink-0 font-mono text-xs">
                        {a.subject.code}
                      </Badge>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                      {a.subject.stream && (
                        <Badge variant="secondary" className="text-[10px]">
                          {a.subject.stream}
                        </Badge>
                      )}
                      {a.subject.series && (
                        <Badge variant="secondary" className="text-[10px]">
                          {a.subject.series}-series
                        </Badge>
                      )}
                      {a.subject.category && (
                        <Badge variant="outline" className="text-[10px]">
                          {a.subject.category}
                        </Badge>
                      )}
                      <span className="ml-auto tabular-nums">{a.periodsPerWeek} periods / week</span>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
