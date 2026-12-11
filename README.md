# Eventora

Eventora is a full-stack event discovery and booking platform for users and administrators. It provides a responsive React interface for browsing events, registering accounts, requesting bookings, tracking booking status, and managing events and reservations.

The project is implemented as a two-part JavaScript application: a Vite-powered React frontend and an Express/MongoDB backend. JWT authentication, email OTP verification, role-based authorization, Mongoose models, and Docker Compose are all included.

## Table of Contents

- [Project Overview](#project-overview)
- [Technology Stack](#technology-stack)
- [Project Architecture](#project-architecture)
- [Project Folder Structure](#project-folder-structure)
- [Prerequisites](#prerequisites)
- [Installation and Setup](#installation-and-setup)
- [How to Run the Project](#how-to-run-the-project)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Features and Modules](#features-and-modules)
- [Build and Deployment](#build-and-deployment)
- [Troubleshooting](#troubleshooting)
- [Future Improvements](#future-improvements)

## Project Overview

### Main Purpose

Eventora lets users:

- Discover events and filter the event list by title.
- View event descriptions, dates, locations, prices, and seat availability.
- Register and verify an account with a one-time password sent by email.
- Submit OTP-verified booking requests.
- View, track, and cancel their bookings.

Administrators can:

- Create and delete events.
- View all users' booking requests.
- Confirm or reject pending bookings.
- Record payment status as `paid` or `not_paid`.
- Monitor total confirmed revenue, paid customers, pending requests, and seat availability.

### Key Features

- Debounced event title search.
- Public event listing and event detail pages.
- Account registration with six-digit email OTP verification.
- Login with JWT sessions stored in browser `localStorage`.
- Protected user and administrator dashboards.
- Role-based event and booking administration.
- Seat deduction on confirmation and restoration on cancellation.
- Duplicate and sold-out booking safeguards.
- Gmail/Nodemailer OTP and booking-confirmation emails.
- MongoDB seed data for demonstrations.
- Docker Compose development/deployment setup.
- GitHub Actions CI for frontend lint/build, backend syntax validation, and Docker image builds.

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | React 19, React DOM 19 |
| Routing | React Router DOM 7 |
| Frontend build tool | Vite 8 |
| Styling | Tailwind CSS 4, PostCSS |
| HTTP client | Axios 1 |
| Icons | React Icons 5 |
| Backend | Node.js, Express 5 |
| Database | MongoDB 7, Mongoose 9 |
| Authentication | JSON Web Tokens (JWT), bcryptjs |
| Email | Nodemailer 9 with Gmail service |
| Development process manager | Nodemon, Concurrently |
| Containers | Docker, Docker Compose, Nginx |
| CI/CD | GitHub Actions |

## Project Architecture

### Overall Structure

Eventora uses a client-server architecture:

```text
Browser
  |
  | HTTP/JSON
  v
React (Vite)  --->  Express REST API  --->  MongoDB
                         |
                         +--> Gmail/Nodemailer
```

### Frontend

The frontend is in `client/`. `main.jsx` mounts the React application and wraps it with `AuthProvider`. `App.jsx` defines browser routes, while `Navbar` and the page components provide the interface.

The shared Axios instance in `client/src/utils/axios.js`:

- Uses `VITE_API_URL` if configured.
- Falls back to `http://localhost:5000/api`.
- Automatically adds `Authorization: Bearer <token>` from `localStorage`.

Authentication state is kept in `AuthContext.jsx`. It stores `userInfo` and `token` in `localStorage`; it does not perform a server-side session lookup on page refresh.

### Backend

The backend is in `server/`. `server.js` initializes Express, enables CORS and JSON parsing, mounts the route groups, and connects to MongoDB.

The backend follows this organization:

```text
Route -> Controller -> Mongoose Model
                 |
                 +-> Authentication middleware
                 +-> Nodemailer utility
```

MongoDB is connected using `MONGODB_URL`, or `mongodb://localhost:27017/eventora` if that variable is absent. The server listens on `PORT`, which defaults to `5000`.

### API Flow

Typical flows are:

1. React sends a request through the shared Axios instance.
2. Express matches the `/api/auth`, `/api/events`, or `/api/bookings` route.
3. Protected routes validate a Bearer JWT and load the corresponding user.
4. Admin routes additionally verify `req.user.role === "admin"`.
5. Controllers perform Mongoose operations.
6. MongoDB returns or stores data.
7. Express returns JSON to the React client.

## Project Folder Structure

```text
Eventora/
├── .github/
│   └── workflows/
│       └── ci.yml                 # Frontend, backend, and Docker CI jobs
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   └── Navbar.jsx        # Main navigation
│   │   ├── context/
│   │   │   └── AuthContext.jsx   # Login/register/OTP client state
│   │   ├── pages/
│   │   │   ├── Home.jsx          # Event search and listing
│   │   │   ├── EventDetail.jsx   # Event details and OTP booking
│   │   │   ├── Login.jsx         # Login and login OTP verification
│   │   │   ├── Register.jsx      # Registration and account OTP verification
│   │   │   ├── UserDashboard.jsx # User booking management
│   │   │   ├── AdminDashboard.jsx# Event and booking administration
│   │   │   ├── PaymentSuccess.jsx# Static success confirmation page
│   │   │   └── PaymentFailed.jsx # Static failure page
│   │   ├── utils/
│   │   │   └── axios.js          # Axios base URL and auth interceptor
│   │   ├── App.jsx               # Application routes
│   │   ├── index.css             # Tailwind import and global styles
│   │   └── main.jsx              # React entry point
│   ├── Dockerfile                # React build and Nginx image
│   ├── nginx.conf                # SPA routing configuration
│   ├── vite.config.js            # Vite and React Compiler setup
│   ├── tailwind.config.js        # Tailwind content configuration
│   ├── postcss.config.js         # Tailwind PostCSS plugin
│   └── package.json              # Frontend dependencies and scripts
├── server/
│   ├── controllers/
│   │   ├── authController.js     # Account registration/login/OTP
│   │   ├── eventController.js    # Event CRUD and filtering
│   │   └── bookingController.js  # Booking and seat operations
│   ├── middleware/
│   │   └── auth.js               # JWT and administrator middleware
│   ├── models/
│   │   ├── User.js               # User schema
│   │   ├── Event.js              # Event schema
│   │   ├── Booking.js            # Booking schema
│   │   └── OTP.js                # Expiring OTP schema
│   ├── routes/
│   │   ├── auth.js               # Authentication endpoints
│   │   ├── events.js             # Event endpoints
│   │   └── bookings.js           # Booking endpoints
│   ├── utils/
│   │   └── email.js              # Gmail/Nodemailer email helpers
│   ├── server.js                 # Express entry point
│   ├── seed.js                   # Destructive demonstration database seed
│   └── package.json              # Backend dependencies and scripts
├── docker-compose.yml            # MongoDB, backend, and frontend services
├── package.json                  # Combined development scripts
└── README.md                     # Project documentation
```

## Prerequisites

| Requirement | Version or requirement in this project |
|---|---|
| Node.js | The root package specifies Node.js `22.19.0`; Docker and CI use Node 22 |
| npm | Required; use the lockfiles with `npm ci` |
| Git | Required to clone the repository |
| MongoDB | Local MongoDB, MongoDB Atlas, or MongoDB 7 through Docker |
| Docker Desktop / Docker Engine | Required only for the Compose setup |
| Gmail account | Required only if account/booking OTP emails should be delivered |
| Java | Not required |

No Java runtime or separate frontend framework CLI is required.

## Installation and Setup

### 1. Clone the repository

```bash
git clone <repository-url>
cd Eventora
```

Replace `<repository-url>` with the actual Git remote URL.

### 2. Install root dependencies

The root dependency provides the concurrent development command.

```bash
npm ci
```

### 3. Install frontend dependencies

```bash
cd client
npm ci
cd ..
```

### 4. Install backend dependencies

```bash
cd server
npm ci
cd ..
```

### 5. Configure MongoDB

You can use MongoDB locally or a hosted MongoDB connection string.

For a local MongoDB installation, the default backend URL is:

```text
mongodb://localhost:27017/eventora
```

Mongoose creates the collections and indexes needed by the application when the server starts. There is no separate migration system or migration command in this repository.

### 6. Configure environment variables

Create `server/.env`:

```dotenv
PORT=5000
MONGODB_URL=mongodb://localhost:27017/eventora
JWT_SECRET=replace_with_a_long_random_secret
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-gmail-app-password
```

Create `client/.env` for a custom API location:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

The repository does not include `.env.example` files. The examples above use placeholders and contain no real credentials.

If the backend runs with Docker Compose, `server/.env` is not automatically passed by the compose file. Set email credentials through the shell or a root `.env` file, such as:

```dotenv
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-gmail-app-password
```

The compose file supplies the MongoDB URL, port, and local JWT secret itself.

### 7. Seed optional demonstration data

The seed script **deletes all existing `User`, `Event`, and `Booking` documents** in the configured database.

```bash
cd server
npm run seed
cd ..
```

It creates an administrator and example users. The seed-defined local demo credentials are:

- Administrator: `admin@eventora.com`
- Example user: `user@eventora.com`
- Password for seeded users: `password123`

## How to Run the Project

### Option 1: Run both applications together

From the repository root:

```bash
npm run dev
```

This runs the backend and frontend concurrently:

- Backend: `http://localhost:5000`
- Frontend: `http://localhost:5173` by default (Vite prints the actual URL)

### Option 2: Run services separately

Terminal 1:

```bash
cd server
npm run dev
```

Terminal 2:

```bash
cd client
npm run dev
```

### Backend production-style command

```bash
cd server
npm start
```

### Frontend build preview

```bash
cd client
npm run build
npm run preview
```

Vite preview defaults to `http://localhost:4173`.

### Start MongoDB locally

If MongoDB is installed as a system service, start it with the method for your operating system. If Docker is used, the Compose MongoDB service is available through:

```bash
docker compose up mongo
```

### Run everything with Docker Compose

Set `EMAIL_USER` and `EMAIL_PASS` in the root shell/environment or root `.env`, then run:

```bash
docker compose up --build
```

Docker Compose URLs:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5000`
- API base: `http://localhost:5000/api`
- MongoDB container: `mongo:27017` from other Compose containers

Stop the complete stack:

```bash
docker compose down
```

Remove the MongoDB named volume as well:

```bash
docker compose down -v
```

## Environment Variables

### Server variables

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URL` | Recommended | MongoDB connection string used by the server and seed script |
| `PORT` | Optional | Express port; defaults to `5000` |
| `JWT_SECRET` | Required for real authentication | Signs and verifies JWT access tokens |
| `EMAIL_USER` | Required for email delivery | Gmail account used as the sender |
| `EMAIL_PASS` | Required for email delivery | Gmail app password or credential used by Nodemailer |

`server/seed.js` also checks `MONGO_URI` as a secondary seed-only database variable, but `MONGODB_URL` is the primary variable used by the server.

### Frontend variable

| Variable | Required | Purpose |
|---|---|---|
| `VITE_API_URL` | Optional | API base URL; falls back to `http://localhost:5000/api` |

### Safe environment examples

`server/.env`:

```dotenv
PORT=5000
MONGODB_URL=mongodb://localhost:27017/eventora
JWT_SECRET=replace_with_a_long_random_secret
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=replace_with_a_gmail_app_password
```

`client/.env`:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Root `.env` for Docker Compose:

```dotenv
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=replace_with_a_gmail_app_password
```

Never commit real credentials or OTP email passwords. `.gitignore` excludes root and nested `.env` files.

## API Documentation

All endpoints use JSON. The Axios client expects the backend base URL to include `/api`.

### Authentication

| Method | Endpoint | Purpose | Authentication |
|---|---|---|---|
| `POST` | `/api/auth/register` | Create a user and send account OTP | None |
| `POST` | `/api/auth/login` | Authenticate credentials; unverified users receive a verification response | None |
| `POST` | `/api/auth/verify-otp` | Verify account OTP and return JWT plus user data | None |

Example registration body:

```json
{
  "name": "Example User",
  "email": "user@example.com",
  "password": "replace-with-a-password"
}
```

### Events

| Method | Endpoint | Purpose | Authentication |
|---|---|---|---|
| `GET` | `/api/events` | List events; optional `category` and `search` query parameters | None |
| `GET` | `/api/events/:id` | Retrieve one event | None |
| `POST` | `/api/events` | Create an event | JWT + admin |
| `PUT` | `/api/events/:id` | Update an event | JWT + admin |
| `DELETE` | `/api/events/:id` | Delete an event | JWT + admin |

Supported event query examples:

```text
/api/events?search=React
/api/events?category=Technology
/api/events?category=Music&search=Neon
```

Example event body:

```json
{
  "title": "Community Tech Meetup",
  "description": "A developer community meetup",
  "date": "2027-01-15T18:00:00.000Z",
  "location": "Community Center",
  "category": "Technology",
  "totalSeats": 100,
  "ticketPrice": 0,
  "image": "https://example.com/event.jpg"
}
```

### Bookings

| Method | Endpoint | Purpose | Authentication |
|---|---|---|---|
| `POST` | `/api/bookings/send-otp` | Send a booking verification OTP | JWT |
| `POST` | `/api/bookings` | Submit a booking after OTP verification | JWT |
| `GET` | `/api/bookings/my` | Get current user's bookings; administrators receive all bookings | JWT |
| `PUT` | `/api/bookings/:id/confirm` | Confirm a booking and optionally set `paymentStatus` | JWT + admin |
| `DELETE` | `/api/bookings/:id` | Cancel a booking owned by the user or by an admin | JWT |

Booking OTP example:

```http
POST /api/bookings/send-otp
Authorization: Bearer <jwt>
```

Booking request body:

```json
{
  "eventId": "<event-mongo-id>",
  "otp": "123456"
}
```

Booking confirmation body:

```json
{
  "paymentStatus": "paid"
}
```

`paymentStatus` may be `paid` or `not_paid`.

### Authentication Header

Protected requests require:

```http
Authorization: Bearer <jwt>
```

## Features and Modules

### Public Event Discovery

The home page lists events, displays image, category, price, date, location, and seat capacity, and debounces title searches.

### Event Details

The event detail route shows complete event information and allows authenticated users to begin an OTP-protected booking flow.

### Authentication and OTP

Registration creates a user with `isVerified: false`, sends an OTP, and requires verification. Login can return a verification state for an unverified account. OTP documents expire after five minutes through a Mongoose TTL index.

### User Dashboard

Users can view their pending, confirmed, and cancelled bookings and cancel bookings for which they are authorized.

### Administrator Dashboard

Administrators can create/delete events, list all bookings, view revenue and paid-customer counts, approve pending requests, and reject/cancel bookings.

### Seat and Booking Management

Confirmed bookings deduct one seat. Cancelling a confirmed booking restores one seat. Pending booking cancellation does not affect seats. Duplicate active bookings are blocked.

### Email Notifications

Nodemailer sends:

- Account-verification OTP emails.
- Booking-verification OTP emails.
- Booking-confirmation emails after admin approval.

### Database Seed

`npm run seed` creates sample users, events, and randomized booking records. It is intended for development because it clears existing data.

## Build and Deployment

### Frontend production build

```bash
cd client
npm ci
npm run build
npm run preview
```

The generated static files are written to `client/dist/`.

For Docker, set `VITE_API_URL` as a build argument:

```bash
docker build --build-arg VITE_API_URL=https://api.example.com/api -t eventora-client ./client
```

The frontend Docker image uses Nginx on port `80` and rewrites unknown routes to `index.html`, supporting React Router deep links.

### Backend production start

```bash
cd server
npm ci --omit=dev
npm start
```

The server Docker image runs on port `5000` with `NODE_ENV=production`.

### Docker Compose deployment

```bash
docker compose up --build -d
docker compose logs -f
```

The Compose setup maps:

- MongoDB data to the `mongo_data` named volume.
- Backend port `5000`.
- Frontend port `3000` to container port `80`.

### CI/CD

The GitHub Actions workflow [.github/workflows/ci.yml](.github/workflows/ci.yml) runs on pushes and pull requests to `main`:

- Frontend: Node 22, `npm ci`, lint, and production build.
- Backend: Node 22, `npm ci`, and `node --check server.js`.
- Docker: builds both service images after frontend and backend checks succeed.

The workflow does not deploy or publish the images. Deployment to a hosting provider is not configured in the repository.

## Troubleshooting

### MongoDB connection failed

- Confirm the database service is running.
- Verify `MONGODB_URL` in `server/.env`.
- For local MongoDB, use `mongodb://localhost:27017/eventora`.
- For Docker Compose, the backend uses `mongodb://mongo:27017/eventora`.
- For Atlas, ensure your network/IP allowlist is configured.

### Backend cannot find environment variables

Ensure `server/.env` is located in `server/`, because `server.js` loads dotenv from the server process working directory. Run the backend with `cd server && npm run dev`.

### Frontend is calling the wrong backend

Set `client/.env`:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Restart Vite after changing `VITE_API_URL`. Vite environment variables are read at startup/build time.

### Login or OTP verification fails

- Confirm `JWT_SECRET` is set and consistent for process restarts.
- Verify Gmail credentials and use an app password if required.
- Check that the OTP arrived within the five-minute TTL.
- Check `EMAIL_USER` and `EMAIL_PASS` in the server environment.

### Port already in use

- Backend: change `PORT` or stop the process using port `5000`.
- Vite: let Vite select another port or stop the conflicting process.
- Docker Compose: stop the local backend/container before using port `5000`, or change the host mapping in `docker-compose.yml`.
- Docker frontend: port `3000` may be changed in `docker-compose.yml`.

### Docker email variables are missing

The Compose file reads `EMAIL_USER` and `EMAIL_PASS` from the shell or root `.env`. Add placeholders or real credentials before starting:

```bash
docker compose up --build
```

Do not use your normal Gmail password if your provider requires app passwords.

### Seed command resets the database

The seed script removes all `User`, `Event`, and `Booking` records. Back up or switch databases before running it.

### Build or lint errors

Run the smallest relevant check:

```bash
cd client
npm run lint
npm run build
```

Backend syntax validation:

```bash
cd server
node --check server.js
```

The backend package defines a placeholder test script and does not contain an implemented test suite.

## Future Improvements

The following improvements are suitable next steps based on the current implementation:

- Integrate a real payment provider; current payment status is manually set by administrators.
- Add route-level frontend guards instead of redirect logic inside dashboard components.
- Improve authentication refresh/session validation instead of relying only on `localStorage`.
- Replace seed credentials and demo passwords with stronger, environment-controlled setup.
- Add password strength validation and password reset flows.
- Add server-side input validation and consistent error response schemas.
- Add automated backend and frontend tests; the current backend `test` script is not implemented.
- Prevent reservation race conditions with MongoDB transactions or atomic seat updates.
- Add pagination, category filtering UI, sorting, and event date filters.
- Add event update functionality to the existing API and UI.
- Add ticket generation/download, QR codes, or calendar integration.
- Externalize all deployment secrets and hosting configuration for CI/CD.
- Add production deployment commands for a chosen cloud provider.
