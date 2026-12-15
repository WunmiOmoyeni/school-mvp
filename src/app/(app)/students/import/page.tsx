import { Card, PageHeader } from "@/components/ui";
import { requireSchool } from "@/lib/session";
import { btn, input } from "@/lib/ui";
import { importStudents } from "../../actions";

export default async function ImportStudents() {
  await requireSchool("students");
  return (
    <>
      <PageHeader title="Import students" subtitle="Paste rows from a spreadsheet saved as CSV. Up to 500 rows at a time." />
      <Card className="max-w-3xl">
        <p className="mb-2 text-sm text-slate-600">One student per line, in this order:</p>
        <code className="mb-4 block rounded-lg bg-slate-50 p-3 text-xs">
          admission no, first name, last name, class, gender, guardian name, guardian phone, guardian email
        </code>
        <p className="mb-3 text-sm text-slate-600">
          Only the first four are required. Classes that don&apos;t exist yet are created. Rows with an admission number that is already in use are skipped.
        </p>
        <form action={importStudents} className="space-y-3">
          <textarea
            name="csv"
            required
            rows={12}
            className={`${input} font-mono`}
            placeholder={"001, Ada, Obi, JSS 1A, Female, Mrs Obi, 08012345678, obi@example.com\n002, Tunde, Bello, JSS 1A, Male"}
          />
          <button className={btn}>Import students</button>
        </form>
      </Card>
    </>
  );
}
