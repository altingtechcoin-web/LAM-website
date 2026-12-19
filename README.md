# LAM Apparel Website

Full-stack **Next.js** application with **Neon PostgreSQL**, **Cloudinary** image storage, **GitHub Actions** CI, and **AWS Amplify** CD.

## Tech Stack
- **Frontend:** Next.js 15 (App Router, React 19, TypeScript)
- **Backend:** Next.js Server-Side API Routes (`src/app/api/**`)
- **Database:** Neon PostgreSQL (`@neondatabase/serverless`, schema in `db/schema.sql`)
- **Storage:** Cloudinary (`src/lib/cloudinary.ts`, `POST /api/upload`)
- **CI:** GitHub Actions (`.github/workflows/ci.yml`)
- **CD:** AWS Amplify (`amplify.yml`)

## Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```env
DATABASE_URL=postgresql://...
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
AUTH_SECRET=your-random-32-char-secret
```

## Owner & Team Access
- Database tables and initial data (including the owner account `vishnu@LAMowner.in` / `vishnu@123`) auto-initialize on first request when `DATABASE_URL` is configured.
- Open `/admin` (or click **Admin** in the footer) to edit homepage copy, clothing items, Cloudinary photos, pricing in `₹`, print methods, view customer quotes/orders, and create accounts for selected team members.

## Local Development & Verification
```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
```
