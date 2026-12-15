// Roles are stored as a plain string on the Better Auth `member` row.
// "x:view" is satisfied by "x" (full access to that area).
const AREAS: Record<string, string[]> = {
  owner: ["*"],
  admin: ["*"],
  teacher: ["students:view", "classes:view", "attendance", "results", "notices", "timetable:view"],
  bursar: ["students:view", "classes:view", "fees"],
};

export const ASSIGNABLE_ROLES = ["admin", "teacher", "bursar"] as const;

export function can(role: string, area: string) {
  const a = AREAS[role] ?? [];
  if (a.includes("*") || a.includes(area)) return true;
  return area.endsWith(":view") && a.includes(area.split(":")[0]);
}

const NAV_AREAS: Record<string, string> = {
  "/dashboard": "",
  "/students": "students:view",
  "/academics": "classes:view",
  "/timetable": "timetable:view",
  "/attendance": "attendance",
  "/results": "results",
  "/fees": "fees",
  "/notices": "notices",
  "/staff": "staff",
  "/access": "access",
  "/settings": "settings",
};

export const allowedHrefs = (role: string) =>
  Object.entries(NAV_AREAS).filter(([, area]) => !area || can(role, area)).map(([href]) => href);
