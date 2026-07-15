export interface Course {
  id: string;
  subject: string;
  teacher: string;
  students: number;
  class_section?: string;
}

export interface Room {
  id: string;
  capacity: number;
}

export interface InstitutionData {
  courses: Course[];
  rooms: Room[];
  timeslots?: { id: string; day: string; time: string }[];
}

export interface TimeSlot {
  start: string;
  end: string;
  isLunch: boolean;
}

export interface ScheduleEntry {
  course_id?: string;
  subject: string;
  teacher: string;
  students?: number;
  room_id: string;
  room_capacity?: number;
  timeslot_id?: string;
  day: string;
  time: string;
  class_section?: string;
}

export interface ScheduleMetrics {
  hard_conflicts: number;
  fitness_score: number;
  total_classes: number;
  total_rooms_used: number;
  total_teachers: number;
}

export interface ScheduleResponse {
  schedule: ScheduleEntry[];
  metrics: ScheduleMetrics;
  error?: string;
}

export interface TimetableConfig {
  rooms: Room[];
  selectedTeachers: string[];
  days: string[];
  timeSlots: { start: string; end: string }[];
  lunchStart: string;
  lunchEnd: string;
}
