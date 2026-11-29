# Cheffest Restaurant

A full-stack restaurant platform for online discovery, menu ordering, table reservations, customer accounts, and front-of-house operations.

## Highlights

- Responsive restaurant website for menu, about, contact, reservation, and testimonial experiences
- Searchable menu with category and dietary filters, item details, ratings, reviews, and availability
- Persistent cart, authenticated checkout, order history, and order status/cancellation workflows
- Live table availability for 12 tables, 60-minute reservation slots, and automatic table assignments
- Reservation confirmation emails and password-reset email templates
- Customer profiles, reservations, order confirmation, feedback, and review flows
- Role-aware staff dashboards for admins, head chefs, cashiers, and managers
- Menu, order, reservation, user, contact, and feedback management
- Revenue overview, payment breakdown, tax summary, daily performance, best-day analysis, and PDF/XLSX exports

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 7, Tailwind CSS 4 |
| Routing and HTTP | React Router 7, Axios |
| UI | Lucide React, component CSS |
| Backend | Node.js ES modules, Express 5 |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt, HTTP-only cookies |
| Media | Cloudinary, Multer |
| Email | Nodemailer |
| Reports | PDFKit, ExcelJS |
| Testing | Node.js built-in test runner |

## Repository structure

```text
.
├── frontend/
│   ├── api/               API clients
│   ├── components/        Shared and feature UI
│   ├── pages/             Route-level screens
│   ├── public/            Static assets
│   └── src/
│       ├── App.tsx        Providers and route definitions
│       ├── contexts/      Auth, cart, and confirmation state
│       └── assets/        Images and visual assets
├── backend/
│   ├── config/            Environment and Cloudinary setup
│   ├── controllers/       Request and business workflows
│   ├── db/                MongoDB connection
│   ├── middleware/        JWT, roles, uploads, and rate limits
│   ├── model/             Mongoose models
│   ├── routes/            Express route modules
│   ├── services/          Revenue and status logic
│   ├── templates/         Transactional email HTML
│   └── utils/             Tokens and order-number helpers
└── README.md
```

## Requirements

- Node.js 20 or newer
- npm 10 or newer
- MongoDB or MongoDB Atlas
- Cloudinary account for menu image uploads
- SMTP credentials for password reset and reservation emails

## Local setup

### 1. Install dependencies

```bash
cd backend
npm install
```

In a second terminal:

```bash
cd frontend
npm install
```

### 2. Configure the backend

Create `backend/.env`:

```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

MONGO_DB_URI=mongodb+srv://username:password@cluster/database
JWT_SECRET_KEY=use-a-long-random-secret

CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

EMAIL_USER=you@example.com
EMAIL_PASS=your-smtp-password
WEBSITE_NAME=Cheffest
```

Never commit credentials or environment files.

### 3. Configure the frontend

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
```

Do not put secrets in `VITE_*` variables because Vite exposes them to browser code.

### 4. Start both applications

Backend:

```bash
cd backend
npm start
```

Frontend:

```bash
cd frontend
npm run dev
```

- API: `http://localhost:5000`
- Web app: `http://localhost:5173`
- Health check: `http://localhost:5000/health`

## Available scripts

### Frontend

```bash
npm run dev
npm run build
npm run lint
npm run preview
```

### Backend

```bash
npm start
npm test
```

Run one backend test file with:

```bash
node --test services/revenue.service.test.js
```

## Frontend routes

### Public

| Route | Feature |
| --- | --- |
| `/` | Restaurant home |
| `/about` | About and restaurant story |
| `/menu` | Featured menu |
| `/our-menu` | Searchable menu and item reviews |
| `/reservation` | Live table reservation |
| `/contact` | Contact form |
| `/signup` | Account registration |
| `/login` | Login |
| `/forgot-password` | Password reset request |
| `/reset-password/:token` | Password reset |

### Customer

| Route | Feature |
| --- | --- |
| `/profile` | View and update profile |
| `/orders` | Order history |
| `/reservations` | Reservation history |
| `/reservations/:id` | Reservation details |
| `/order-confirmation` | Order confirmation |
| `/booking-confirmation` | Reservation confirmation |
| `/feedback-confirmation` | Feedback confirmation |

### Staff and administration

| Route | Feature |
| --- | --- |
| `/dashboard` | Admin overview |
| `/manage-items` | Menu management |
| `/manage-orders` | Order management |
| `/manage-reservations` | Reservation management |
| `/manage-communications` | Contact and feedback management |
| `/users` | User administration |
| `/revenue-dashboard` | Revenue analytics and exports |
| `/cashier-dashboard` | Cashier workflow |
| `/headchef-dashboard` | Head-chef workflow |

Unknown paths render the application error page.

## API

The Express server mounts these route domains:

| Base path | Responsibilities |
| --- | --- |
| `/signup`, `/login`, `/logout` | Account authentication |
| `/forgot-password`, `/reset-password/:token`, `/validate-token/:token` | Password recovery |
| `/user-details`, `/update-user-details` | Current customer profile |
| `/items` | Public menu and protected item management |
| `/reviews` | Item reviews and deletion |
| `/cart` | Authenticated cart storage |
| `/order` | Checkout, history, status, cancellation, and payment |
| `/reservation` | Availability, booking, history, and reservation management |
| `/feedback` | Feedback submission, testimonials, moderation |
| `/contact` | Contact submission and message management |
| `/user` | Admin user management |
| `/revenue` | Revenue metrics, summaries, trends, and exports |

Protected requests can use:

```http
Authorization: Bearer <jwt>
```

or the `jwt` HTTP cookie created during authentication. The backend verifies every protected request and applies role or admin middleware where needed.

### Reservation availability

`GET /reservation/availability` provides table availability for a date and time. Reservations use a 60-minute duration across 12 tables. Party sizes are matched to table capacity combinations of 2, 4, and 6 seats.

## Authentication and roles

The application supports guest browsing and authenticated customers. Administrative routes are limited by JWT and role middleware.

Operational roles include:

- `customer`
- `admin`
- `manager`
- `staff`
- `head-chef`
- `cashier`

Do not treat frontend route visibility as authorization. The API remains the security boundary.

## Security and rate limiting

The backend enables CORS for local development and `FRONTEND_URL`, cookie parsing, JSON and form parsing, and IP-based rate limiting.

- General API limit: 300 read requests or 100 write requests per 15 minutes
- Authentication limit: 5 attempts per 15 minutes
- Forgot-password limit: 3 requests per hour
- Password-reset limit: 5 attempts per hour
- Contact limit: 5 submissions per hour
- Feedback limit: 10 submissions per hour
- Review limit: 10 requests per hour
- Reservation limit: 5 submissions or updates per hour
- Order creation limit: 20 requests per 15 minutes

Use HTTPS and secure, unique credentials in production.

## Testing

Backend tests cover revenue calculations, reservation availability, order status behavior, and optional JWT handling.

```bash
cd backend
npm test
```

Before a pull request, also run:

```bash
cd frontend
npm run lint
npm run build
```

## Deployment

### Frontend

Set:

```env
VITE_API_URL=https://api.example.com
```

The production build is Vercel-ready with `frontend/vercel.json`, which rewrites routes to `index.html` for React Router.

```bash
cd frontend
npm run build
```

### Backend

Deploy the `backend` directory as a Node.js service with `NODE_ENV=production` and the environment variables listed above.

- Set `FRONTEND_URL` to the exact deployed frontend origin.
- Allow the server through MongoDB Network Access.
- Keep Cloudinary and SMTP credentials in the hosting secret manager.
- Deploy behind HTTPS so authentication cookies work securely.

## Documentation

- [Frontend guide](./frontend/README.md)
- [Backend API guide](./backend/README.md)

## Author

- **Sampad Mondal**
- GitHub: [SampadMondal-git](https://github.com/SampadMondal-git)

Copyright © 2026 Sampad Mondal. All rights reserved unless a repository license states otherwise.
