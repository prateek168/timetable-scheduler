import type { InstitutionData, ScheduleResponse, TimetableConfig } from "./types";

export async function fetchInstitutionData(): Promise<InstitutionData> {
  const res = await fetch("/api/data");
  if (!res.ok) {
    throw new Error("Failed to load institutional data");
  }
  return res.json();
}

export async function postSchedule(
  data: InstitutionData,
  config: TimetableConfig,
): Promise<ScheduleResponse> {
  const response = await fetch("/api/schedule", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data, config }),
  });
  const result: ScheduleResponse = await response.json();
  return result;
}
