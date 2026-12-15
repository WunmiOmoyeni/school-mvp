# School MVP

Next.js 15 (App Router) + TypeScript + Tailwind 4 + Prisma 6 (Neon Postgres) + Better Auth (organization plugin).
One organization = one school, and every domain row carries `organizationId`.

## Run it
1. `npm install`
2. `cp .env.example .env` and fill in `DATABASE_URL` and `BETTER_AUTH_SECRET`
3. `npx prisma db push` (also regenerates the Prisma client; run it again after pulling schema changes)
4. `npm run dev`, open http://localhost:3000, create an account, then name your school

## Staff side (/dashboard)
Classes, students, attendance, results (CA 40 + exam 60, grades A-F), report cards, fees per class per term with payments,
and Access codes. Results stay hidden from students and parents until you press "Publish results" on the Results page.

## Student and parent portal (/portal/login)
- Staff generate codes per class under "Access codes": one student code and one parent code per student, printed as slips.
- Only a SHA-256 hash of each code is stored, so codes are shown once at generation. Regenerating with "replace" kills the old code and signs that student out everywhere.
- Students see results and attendance. Parents see results, attendance and fees (balance and payment history).
- Sessions live in the database (12 hours) behind an httpOnly cookie. Failed logins are throttled to 10 per IP per 15 minutes.

## Not built yet
1. A parent with several children: link codes by guardian phone/email so one login shows all of them
2. Staff roles: only owner/admin can change fees and results; teachers limited to their classes
3. Past terms in the portal, term rollover, subject management per class
4. Paystack or Flutterwave, SMS/WhatsApp/email notifications (Resend), Excel import, class positions
