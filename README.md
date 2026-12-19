# Eventora

Eventora is a MERN event catalog and single-ticket booking app. The Vite client uses React, Tailwind CSS and React Router. Express serves JSON under `/api`. Mongoose connects to MongoDB and Nodemailer delivers Gmail verification and confirmation messages.

## Run locally

Use Node 22.19 or a compatible Node 22 release, npm and a MongoDB 7+ replica set (including Atlas). Booking and inventory changes use transactions. A standalone MongoDB server will fail the startup check. Use a new replica set for local development or the Compose setup below. Back up existing data before changing any deployment topology.

1. Install dependencies in the repository root.

   ```sh
   npm ci
   npm ci --prefix client
   npm ci --prefix server
   ```

2. Use [.env.example](.env.example) as a reference for `server/.env`. Preserve existing settings. Set `MONGODB_URL`, a high-entropy `JWT_SECRET`, `EMAIL_USER` and a Gmail app password in `EMAIL_PASS`. Generate a secret locally with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`. Keep it private.
3. Run `npm run dev` from the root. Open [Eventora](http://localhost:5173). The Vite proxy forwards `/api` to port 5000. Use `npm run client` and `npm run server` for separate processes. The app ignores legacy `VITE_API_URL` values. For a different API port update the dev proxy too.
4. Check [API health](http://localhost:5173/api/health). If startup fails, check database access, replica set membership, index permissions, and duplicate active bookings. Resolve duplicates manually after reviewing booking and seat records. Startup never removes records to resolve conflicts.

Use an existing administrator or register and verify a user, then have a trusted database operator assign that specific account the admin role. Public registration always creates users. Existing sessions issued before the JWT change require a new login.

## Using Eventora

- Search by name, venue or category. Filters persist in the URL using `q`, `location`, `category`, `date`, `sort` and `saved`. Upcoming excludes events from their start time onward. An entirely expired catalog opens in the past-events view. Saved IDs are local to this browser and shared by its users.
- Event dates use the administrator's browser timezone. The client submits ISO timestamps and displays local time. Prices are in INR. Use HTTPS photo URLs.
- A booking request requires a six-digit email code. Codes expire in five minutes, allow five guesses, and can be replaced after 30 seconds. For a failed registration email, sign in with the same credentials to request another code.
- One pending or confirmed request is allowed per attendee and event. Only confirmation consumes a seat. Cancelling a confirmed booking restores one seat. Cancellation retains the payment record. Admins record paid or unpaid manually. There is no payment gateway or automatic refund.
- Event deletion leaves historical bookings visible. Review active requests before deleting an event. Confirmation email delivery is best effort after commit. Check the dashboard for authoritative status.
- Optional local demos use `npm run seed --prefix server` with an explicit `DEMO_PASSWORD` of at least 12 characters. This targets only an empty loopback `eventora_demo` database, ignores the app URI and never resets data. Do not use it with production. Demo addresses are reserved test addresses and cannot receive email.

## API

Send JSON for POST and PUT. Protected requests use `Authorization: Bearer <token>`. Tokens last 12 hours. Authorization checks the current database user.

| Method and path                                                | Access and behavior                                                 |
| -------------------------------------------------------------- | ------------------------------------------------------------------- |
| GET /api/health                                                | Readiness                                                           |
| GET /api/events                                                | Public catalog, optional search, category and when=upcoming or past |
| GET /api/events/:id                                            | Event details                                                       |
| POST /api/events, PUT or DELETE /api/events/:id                | Administrator event management                                      |
| POST /api/auth/register, /api/auth/login, /api/auth/verify-otp | Account access and verification                                     |
| POST /api/bookings/send-otp                                    | Authenticated, accepts eventId                                      |
| POST /api/bookings                                             | Authenticated, accepts eventId and otp                              |
| GET /api/bookings/my                                           | Personal history or all bookings for administrators                 |
| PUT /api/bookings/:id/confirm                                  | Administrator, paymentStatus of paid or not_paid                    |
| DELETE /api/bookings/:id                                       | Owner or administrator cancellation                                 |

## Verification

Run from the repository root.

```sh
npm run lint
npm test --prefix server
npm run build --prefix client
npm run test:ui
```

The backend suite starts its own temporary loopback replica set with `mongod` on PATH. It stubs outbound email and never connects to the configured application database. CI uses `npm run test:db --prefix server` against a disposable replica set at port 27018. Playwright requires Chrome and a running frontend. It intercepts API requests with test-only fixtures. Override `APP_URL` for a local production build.

## Docker and deployment

Compose uses the root `.env` for interpolation. Supply `JWT_SECRET` (at least 32 characters), `EMAIL_USER`, `EMAIL_PASS` and the exact comma-separated browser origins in `CLIENT_ORIGIN`. Never put secrets in client variables. The default deployment uses the private `mongo_data` volume and initializes a single-node replica set named rs0. Back up any prior standalone volume before upgrading. Set `COMPOSE_MONGODB_URL` to use a separate managed replica set. The local Mongo service still starts with this override.

```sh
docker compose config --quiet
docker compose up --build --wait
docker compose ps
curl -fsS http://127.0.0.1:3000/api/health
docker compose down
```

Open [the Compose app](http://127.0.0.1:3000). Nginx serves static assets and deep links and proxies the API on the same origin. Only Nginx publishes a loopback port. Avoid volume removal commands. Without Compose, serve `client/dist` behind a same-origin reverse proxy and run `npm start --prefix server` with `NODE_ENV=production`. Adapt the Docker DNS resolver and upstream hostname in the supplied Nginx config for other networks.

Before public use, terminate TLS, use an authenticated backed-up production replica set, verify Gmail delivery, configure monitoring and restrict direct API access. The bundled single-node database is for private use and provides no high availability. Set `TRUST_PROXY=1` only behind a trusted single proxy that overwrites forwarding headers. Configure real client IP handling for additional proxy layers. Rate limits are per process. Use a shared store before scaling horizontally. Review browser token storage and the content security policy with your threat model.

GitHub Actions runs lint, a client build, isolated database tests, a Compose health and routing smoke test, and Chrome tests. It does not deploy or publish images.

### Existing Render services

The Docker frontend uses the `client` root directory. Nginx renders its config on container startup and proxies `/api/` to the separate backend for `eventora-ankit.onrender.com`. The default outside that hostname is Compose's `http://server:5000`. Override `API_ORIGIN` on the frontend container for other hosts. Use the trusted backend origin only, without a trailing slash or `/api`. The frontend never needs database or email secrets.

Deploy the Docker backend from `server` and check `/api/health` before relying on the upgraded booking endpoints. Check both services' deployed commit IDs against GitHub main. For CI-gated deployments, inspect the Actions run if the live commit remains unchanged. Test the built Nginx frontend with `APP_URL` set to its local URL and run `npm run test:ui`. Vite preview alone does not enforce the production content security policy.
