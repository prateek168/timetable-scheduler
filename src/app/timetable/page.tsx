import dynamic from "next/dynamic";

const TimetablePageClient = dynamic(
  () => import("@/components/timetable/TimetablePageClient"),
  {
    ssr: false,
    loading: () => (
      <div className="container py-16 text-center text-muted-foreground">
        Loading scheduler…
      </div>
    ),
  },
);

export default function TimetablePage() {
  return <TimetablePageClient />;
}
