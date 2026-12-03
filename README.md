# Truppen-Dashboard

An independent, unofficial portfolio dashboard for Travian Kingdoms. It is not affiliated with Travian Games GmbH. The SVG icons in `public/icons/` were drawn for this project.

## Run locally

Use Node.js 22.12 or later, npm, and an empty local PostgreSQL database.

1. Copy `env-template.txt` to `.env`. Set `DATABASE_URL` to your local database, choose local admin credentials, and generate a random `JWT_SECRET`. Keep the file out of Git.
2. Run `npm ci --ignore-scripts`, then `npx prisma generate`.
3. With the local database selected, run `npx prisma migrate deploy` to create the tables.
4. Run `npm run dev` and open `http://localhost:3000/admin/login` to create a test player.

Use `npm run build` to check the production build. The separate `npm run build:netlify` command runs database repair and data migration scripts against its configured database before building.
