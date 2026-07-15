"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Database, Zap } from "lucide-react";

export default function HomePage() {
  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-background">
        <div
          className="absolute inset-0 opacity-[0.35] dark:opacity-[0.25]"
          style={{
            backgroundImage: `
              linear-gradient(to right, hsl(var(--border)) 1px, transparent 1px),
              linear-gradient(to bottom, hsl(var(--border)) 1px, transparent 1px)
            `,
            backgroundSize: "48px 48px",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background via-transparent to-muted/30" />
      </div>

      <div className="container flex flex-col items-center justify-center py-24 md:py-32 text-center px-4">
        <Badge variant="secondary" className="mb-8 px-4 py-1.5 text-sm rounded-full border border-border">
          <Zap className="h-3.5 w-3.5 mr-1.5" />
          Powered by Genetic Algorithms
        </Badge>

        <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight text-foreground max-w-4xl leading-[1.05]">
          Class Scheduler
        </h1>

        <p className="mt-8 text-lg md:text-xl text-muted-foreground max-w-xl leading-relaxed">
          Generate conflict-free timetables in seconds.
        </p>

        <div className="mt-12 flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <Link href="/timetable" className="w-full sm:w-auto">
            <Button size="lg" className="w-full sm:w-auto h-11 px-8">
              <Calendar className="mr-2 h-5 w-5" />
              Generate timetable
            </Button>
          </Link>
          <Link href="/data" className="w-full sm:w-auto">
            <Button size="lg" variant="outline" className="w-full sm:w-auto h-11 px-8 border-border">
              <Database className="mr-2 h-5 w-5" />
              View data
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
