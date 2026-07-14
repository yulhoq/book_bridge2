# Campus Book Sharing Platform — Backend

Production-ready REST API for a campus book-sharing platform.

**Stack:** Node.js · Express.js · PostgreSQL · Prisma ORM · JWT · bcrypt
**Deploy targets:** Supabase (Postgres) + Vercel (serverless), or any Node host.

---

## 1. Folder structure

```
campus-book-sharing-backend/
├── api/
│   └── index.js              # Vercel serverless entrypoint (exports the Express app)
├── prisma/
│   ├── schema.prisma          # Source-of-truth data model (mirrors campus_book_sharing_schema.sql)
│   ├── seed.js                 # Seeds categories + a default admin user
│   └── migrations/
│       ├── migration_lock.toml
│       └── 20260714000000_init/migration.sql
├── src/
│   ├── config/
│   │   ├── env.js              # Centralized, validated environment config
│   │   └── db.js               # Prisma client singleton (+ BigInt JSON fix)
│   ├── middleware/
│   │   ├── auth.middleware.js       # authenticate / requireAdmin / optionalAuthenticate
│   │   ├── error.middleware.js      # Centralized error handler (incl. Prisma error mapping)
│   │   ├── notFound.middleware.js
│   │   ├── rateLimit.middleware.js  # apiLimiter, authLimiter
│   │   └── validate.middleware.js   # Zod-based request validation
│   ├── validations/            # Zod schemas per resource
│   ├── services/                # Business logic, all Prisma calls live here
│   ├── controllers/             # Thin HTTP layer calling services
│   ├── routes/                  # Express routers per resource + aggregator (index.js)
│   ├── utils/                   # ApiError, ApiResponse, asyncHandler, jwt, pagination
│   ├── app.js                   # Express app assembly (security, routes, error handling)
│   └── server.js                # Local/traditional server bootstrap (app.listen)
├── .env.example
├── .gitignore
├── package.json
└── vercel.json
```

Layering: **routes → validate (middleware) → controller → service → Prisma**. Controllers never
touch Prisma directly; all business rules (ownership checks, status transitions, reputation
recalculation, etc.) live in `src/services/*`.

---

## 2. Environment variables

Copy `.env.example` to `.env` and fill in real values:

| Variable         | Required | Description                                                                 |
|-------------------|----------|-------------------------------------------------------------------------------|
| `DATABASE_URL`    | Yes      | Supabase Postgres connection string (use the **pooled** connection for Vercel) |
| `DIRECT_URL`      | No       | Non-pooled connection, useful if you later add it to `schema.prisma` for migrations |
| `JWT_SECRET`      | Yes      | Long random string used to sign JWTs                                         |
| `JWT_EXPIRES_IN`  | No       | Token lifetime, e.g. `7d` (default: `7d`)                                    |
| `CLIENT_URL`      | No       | Comma-separated allowed CORS origin(s) (default: `*`)                        |
| `PORT`            | No       | Local server port (default: `5000`)                                          |

**Supabase note:** in the Supabase dashboard, use the "Connection pooling" URI (port `6543`,
PgBouncer) as `DATABASE_URL` for the deployed app — this is required for serverless
environments like Vercel that open many short-lived connections. Append
`?pgbouncer=true&connection_limit=1` to that URL.

---

## 3. Local setup

```bash
npm install
cp .env.example .env        # then edit .env with your real DATABASE_URL / JWT_SECRET
npx prisma migrate deploy   # applies the committed migration to your database
npx prisma db seed          # optional: seeds categories + an admin user
npm run dev                 # starts on http://localhost:5000 with nodemon
```

The included migration (`prisma/migrations/20260714000000_init`) was written to exactly match
`prisma/schema.prisma` and has been applied against a live PostgreSQL 16 instance to confirm it
runs cleanly end-to-end — `prisma migrate deploy` will apply it directly with no extra steps.

If you ever change `schema.prisma`, generate a new migration with:

```bash
npx prisma migrate dev --name your_change_description
```

---

## 4. Production build / deploy

Exactly the sequence requested:

```bash
npm install
npx prisma migrate deploy
npm run build      # runs `prisma generate`
npm start           # node src/server.js
```

### Deploying to Vercel

1. Push this repo to GitHub and import it in Vercel.
2. Set the environment variables (`DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`)
   in Vercel → Project → Settings → Environment Variables.
3. Vercel will run `npm install` (which triggers `prisma generate` via `postinstall`) and use
   `api/index.js` (declared in `vercel.json`) as the serverless entrypoint — the same Express
   `app` used locally, so behavior is identical.
4. Run `npx prisma migrate deploy` from your local machine (or a CI step) pointed at the
   production `DATABASE_URL` before/after each deploy that changes the schema. Vercel's build
   step does not run migrations automatically by design, to avoid concurrent deploys racing
   migrations.

### Deploying to a traditional Node host (Render, Railway, EC2, etc.)

`npm start` runs `src/server.js`, which calls `app.listen(PORT)` directly — no extra
configuration needed beyond the environment variables above.

---

## 5. API overview

Base path: `/api/v1`

| Resource       | Routes                                                                                      |
|----------------|-----------------------------------------------------------------------------------------------|
| Auth           | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `PATCH /auth/change-password`     |
| Users          | `GET /users/me`, `PATCH /users/me`, `PATCH /users/me/photo`, `GET /users/:id`                |
| Books          | `GET /books`, `GET /books/:id`, `POST /books`, `PATCH /books/:id`, `DELETE /books/:id`, `GET /books/categories` |
| Borrow requests| `POST /borrow/requests`, `GET /borrow/requests/sent`, `GET /borrow/requests/received`, `PATCH /borrow/requests/:id/accept|reject|cancel` |
| Transactions   | `PATCH /borrow/transactions/:transactionId/return`, `GET /borrow/history/borrowed`, `GET /borrow/history/lent` |
| Wishlist       | `GET /wishlist`, `POST /wishlist`, `DELETE /wishlist/:bookId`                                |
| Reviews        | `POST /reviews`, `PATCH /reviews/:id`, `DELETE /reviews/:id`, `GET /reviews/book/:bookId`, `GET /reviews/user/:userId` |
| Notifications  | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`, `POST /notifications` (admin) |

All protected routes expect `Authorization: Bearer <token>`.

Every response follows the same envelope:

```json
{ "success": true, "statusCode": 200, "message": "...", "data": { ... }, "meta": { ... } }
```

List endpoints include `meta`: `{ page, limit, total, totalPages, hasNextPage, hasPrevPage }`.

---

## 6. Security measures included

- **Helmet** for secure HTTP headers, **CORS** restricted to `CLIENT_URL`.
- **express-rate-limit**: a general `/api` limiter plus a stricter limiter on `/auth/*`.
- **express-mongo-sanitize** + **xss-clean** + **hpp** for input sanitization / parameter
  pollution protection.
- **Zod** validation on every mutating and search endpoint (`validate.middleware.js`).
- **bcryptjs** with 12 salt rounds for password hashing; passwords are never returned in
  any response.
- **JWT** access tokens (`HS256`), verified + user re-fetched (and `isActive` re-checked) on
  every authenticated request.
- Centralized **error middleware** normalizes Prisma errors (unique constraint, FK violation,
  not-found) into clean 4xx responses and never leaks stack traces in production.
- All IDs are Postgres `BIGINT`s handled as JS `BigInt` end-to-end (serialized to strings in
  JSON responses) to avoid precision loss at scale.

## 7. Design notes worth knowing

- **Profile photo upload**: Vercel serverless functions have an ephemeral filesystem, so this
  API does not accept raw multipart file uploads for permanent storage. `PATCH /users/me/photo`
  accepts a `profilePhotoUrl` — upload the file client-side directly to a Supabase Storage
  bucket (or S3/Cloudinary) and pass the resulting public URL here. This is the standard,
  scalable pattern for serverless backends.
- **Full-text search**: `GET /books?search=...` uses `ILIKE` against title/author/isbn via
  Prisma for portability. The schema also provisions the GIN `to_tsvector` index from your
  original SQL (`idx_books_fulltext`) so you can switch to `to_tsvector @@ plainto_tsquery(...)`
  via `prisma.$queryRaw` later for ranked full-text search without a further migration.
- **Denormalized `owner_id`** on `borrow_requests` (as documented in your schema) is preserved
  and used to avoid an extra join when authorizing accept/reject actions.
- **Soft deletes** for books (`is_active = false`) preserve borrow/review history integrity
  instead of hard-deleting rows referenced by transactions and reviews.
