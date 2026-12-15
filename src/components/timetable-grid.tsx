export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

type Slot = { day: number; period: number; subject: { name: string } };

export function TimetableGrid({ slots }: { slots: Slot[] }) {
  const periods = [...new Set(slots.map((s) => s.period))].sort((a, b) => a - b);
  if (periods.length === 0) return <p className="text-sm text-slate-500">No timetable has been set for this class yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-sm">
        <thead>
          <tr className="text-left text-xs font-medium text-slate-500">
            <th className="py-2 pr-3">Period</th>
            {DAYS.map((d) => <th key={d} className="py-2 pr-3">{d}</th>)}
          </tr>
        </thead>
        <tbody>
          {periods.map((p) => (
            <tr key={p} className="border-t border-slate-100">
              <td className="py-2 pr-3 text-slate-500">{p}</td>
              {DAYS.map((_, i) => (
                <td key={i} className="py-2 pr-3">{slots.find((s) => s.day === i + 1 && s.period === p)?.subject.name ?? ""}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
