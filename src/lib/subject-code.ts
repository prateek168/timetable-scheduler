/** Heuristic subject metadata + codes (KCS34, BOE02, BCS034-style). */

export function inferStream(subjectName: string): string {
  const n = subjectName.toLowerCase();
  if (
    /english|communication|soft|skill|ethics|humanit|management|economics|environmental science/.test(
      n,
    )
  ) {
    return "OE";
  }
  if (/circuit|electronic device|vlsi|signal/.test(n)) return "EC";
  if (/chemistry|physics|mathematics|math\b/.test(n)) return "BS";
  return "CS";
}

export function inferCategory(subjectName: string): string {
  const n = subjectName.toLowerCase();
  if (/english|communication|soft|skill|ethics/.test(n)) return "SoftSkill";
  if (/lab|workshop|practical/.test(n)) return "Lab";
  return "Core";
}

/** Alternate K / B series by stable hash of name. */
export function inferSeries(subjectName: string): "K" | "B" {
  let h = 0;
  for (let i = 0; i < subjectName.length; i++) h = (h + subjectName.charCodeAt(i) * (i + 1)) % 997;
  return h % 2 === 0 ? "K" : "B";
}

/** Deterministic code from name so DB syncs stay stable across runs. */
export function buildStableSubjectCode(name: string): string {
  const stream = inferStream(name);
  const series = inferSeries(name);
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const num = String((Math.abs(h) % 90) + 10);
  if (stream === "OE") return `${series}OE${num}`;
  if (stream === "BS") return `${series}BS${num}`;
  if (stream === "EC") return `${series}EC${num}`;
  return `${series}CS${num}`;
}
