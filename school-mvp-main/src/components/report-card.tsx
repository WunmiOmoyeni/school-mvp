import { fmtDate, GRADING_KEY, gradeFor, naira, ordinal } from "@/lib/grade";
import type { Report } from "@/lib/report";

export function ReportCard({ r, owing }: { r: Report; owing?: number }) {
  const { school, profile, student, term, scores, remark } = r;
  const contact = [profile?.address, profile?.phone, profile?.email].filter(Boolean).join(" | ");
  return (
    <article className="mx-auto max-w-3xl overflow-hidden rounded-xl border border-slate-200 bg-white print:max-w-none print:rounded-none print:border-0">
      <header className="bg-navy-900 px-6 py-5 text-white print:border-b-2 print:border-navy-900 print:bg-white print:text-navy-900">
        <h2 className="text-xl font-bold">{school.name}</h2>
        {contact && <p className="mt-0.5 text-sm text-teal-200 print:text-slate-600">{contact}</p>}
        {profile?.motto && <p className="mt-1 text-xs italic text-navy-100 print:text-slate-500">{profile.motto}</p>}
      </header>

      <div className="p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold">{student.lastName} {student.firstName}</h3>
            <p className="text-sm text-slate-600">
              Admission no. {student.admissionNo}, {student.schoolClass.name}
            </p>
          </div>
          <p className="text-sm font-medium text-teal-800">Report card, {term.name} {term.session}</p>
        </div>

        {scores.length === 0 ? (
          <p className="rounded-lg bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">No results have been entered for this term yet.</p>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-medium text-slate-500">
                <th className="py-2 pr-3">Subject</th><th className="py-2 pr-3">CA /40</th><th className="py-2 pr-3">Exam /60</th>
                <th className="py-2 pr-3">Total</th><th className="py-2 pr-3">Grade</th><th className="py-2">Remark</th>
              </tr>
            </thead>
            <tbody>
              {scores.map((s) => {
                const t = s.ca + s.exam;
                const g = gradeFor(t);
                return (
                  <tr key={s.id} className="border-b border-slate-100 text-sm">
                    <td className="py-2 pr-3">{s.subject.name}</td><td className="py-2 pr-3">{s.ca}</td><td className="py-2 pr-3">{s.exam}</td>
                    <td className="py-2 pr-3 font-medium">{t}</td>
                    <td className={`py-2 pr-3 font-semibold ${g.grade === "F" ? "text-red-700" : "text-teal-700"}`}>{g.grade}</td>
                    <td className="py-2">{g.remark}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <Fact label="Total" value={String(r.total)} />
          <Fact label="Average" value={r.average.toFixed(1)} />
          <Fact label="Position" value={r.rank ? `${ordinal(r.rank.position)} of ${r.rank.outOf}` : "-"} />
          <Fact label="Attendance" value={`${r.attendance.present + r.attendance.late} present, ${r.attendance.absent} absent`} />
        </div>
        {owing !== undefined && owing > 0 && (
          <p className="mt-3 text-sm text-amber-800">Outstanding school fees: <b>{naira(owing)}</b></p>
        )}

        <div className="mt-5 space-y-3 text-sm">
          <p><span className="font-medium">Class teacher&apos;s remark:</span> {remark?.teacher || "-"}</p>
          <p><span className="font-medium">Principal&apos;s remark:</span> {remark?.principal || "-"}</p>
        </div>
        <div className="mt-8 flex items-end justify-between gap-6 text-xs text-slate-500">
          <p className="max-w-sm">{GRADING_KEY}</p>
          <p className="shrink-0 border-t border-slate-400 pt-1 text-slate-700">
            {profile?.principalName ? `${profile.principalName}, Principal` : "Principal"}
          </p>
        </div>
        <p className="mt-2 text-xs text-slate-400">Printed {fmtDate(new Date())}</p>
      </div>
    </article>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}
