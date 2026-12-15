# School Manager

Multi-tenant school management system. Next.js 15 (App Router), TypeScript, Tailwind 4, Prisma 6 on Neon Postgres, Better Auth (organization plugin), lucide-react.
One organization = one school; every domain row carries `organizationId`, and every server action re-checks it.

## Run it
1. `npm install`
2. `cp .env.example .env`, then set `DATABASE_URL` and `BETTER_AUTH_SECRET` (`openssl rand -base64 32`)
3. `npx prisma db push` (adds the new tables and columns; existing data is kept)
4. `npm run dev`, open http://localhost:3000, create an account, name your school

The brand name shown in the sidebar and portal lives in `src/lib/brand.ts`. Colours are the `navy-*` scale in `src/app/globals.css` plus Tailwind's teal.

## Staff side
- Dashboard: students, staff, today's attendance, fees collected vs expected, latest payments, enrolment per class, notices
- Students: search and filter, enrol, edit, withdraw/graduate, delete, CSV import, profile, printable report card
- Academics: terms (start a new term, make current, publish results), classes with class teachers, subjects, promote a class
- Timetable: weekly grid per class (8 periods, Mon-Fri)
- Attendance: daily register per class with running totals
- Results: score entry (CA 40 + exam 60), grades A-F, publish per term, class broadsheet with positions, report cards with remarks
- Fees: fee per class per term, record payments, printable receipts, who has paid / who owes, payment history
- Notices: post to everyone, parents or students
- Staff: add staff by email, roles (admin, teacher, bursar), remove
- Portal codes: printable slips; only hashes are stored
- Settings: school name, address, phone, email, motto, principal

### Roles
| Role | Can do |
| --- | --- |
| owner, admin | everything |
| teacher | attendance, results and remarks, notices; view students, classes, timetable |
| bursar | fees and receipts; view students and classes |

Staff must create an account on the sign-in page first; the owner then adds their email under Staff.

## Student and parent portal (/portal/login)
Students and parents sign in with a code (one per student, one per parent). Students see published results, attendance, timetable and notices. Parents also see fees and payment history.
Sessions are stored in the database (12 hours) behind an httpOnly cookie; failed logins are throttled to 10 per IP per 15 minutes; replacing a code signs that student out everywhere.

## Good next steps
1. A parent with several children: link by guardian phone or email so one login shows every child
2. Paystack or Flutterwave online payments, SMS/WhatsApp/email notifications
3. Teacher-to-subject-to-class assignment (so teachers only see their own classes)
4. Audit log of who changed scores and payments
5. Backups and a data export for each school
