# SplitMate

> Modern, frictionless group expense sharing and debt simplification for friends, roommates, and travel circles.

---

## Overview

**SplitMate** is a full-featured, production-ready MERN stack application designed to make shared finances effortless and transparent. It combines a sleek, responsive design system with a robust Express and MongoDB backend. Users can manage shared expenses, divide costs using multiple split algorithms (equal, exact, percentage), calculate debt simplifications, record settlements with UPI payment support, and monitor their live financial balances and analytics.

---

## Features

- **Intuitive Landing & Onboarding**: Engaging visual presentation with clear value propositions, interactive UI showcases, and direct onboarding.
- **Secure Authentication**: JWT-based session security with bcrypt password hashing, profile management, and password update flows.
- **Group Circle Management**: Create and configure circles for roommates, trips, and projects with support for custom currencies and member roles.
- **Multi-Algorithm Expense Splitting**:
  - **Equal Split**: Automatically distributes costs evenly among selected participants.
  - **Exact Split**: Allows specifying exact currency contributions down to the minor currency unit (cents/paise).
  - **Percentage Split**: Computes proportionate share breakdowns totaling 100%.
- **Live Balance Engine**: Automatically computes net balances across all group members.
- **Debt Simplification**: Implements a greedy minimum-cash-flow algorithm to reduce total transfers and suggest optimal settlements.
- **Settlement & UPI Integration**: Record settlements between members, track payment states (`pending`, `sent`, `completed`), and generate instant UPI deep links.
- **Activity Timeline**: Real-time event log tracking group expenses, settlements, and member changes.
- **Analytics & Dashboard Overview**: Visual charts displaying monthly spend trends, category distributions, and overall personal obligations.
- **Responsive & Accessible Design**: Engineered with clean typography, dark/light theme switching, and optimized for mobile, tablet, laptop, and desktop viewports.

---

## Technology Stack

### Frontend
- **Framework**: React 18 with Vite
- **Routing**: React Router 6 (nested and protected route architecture)
- **Data Fetching & Cache**: TanStack React Query v5
- **Styling**: Tailwind CSS with custom theme variables and utility tokens
- **Animations**: Motion (Framer Motion)
- **Icons**: Lucide React
- **Data Visualization**: Chart.js & React-ChartJS-2

### Backend
- **Runtime**: Node.js (v18+)
- **Server**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JSON Web Tokens (jsonwebtoken) & bcryptjs
- **Middleware**: CORS, Express JSON parser, custom auth middleware

---

## Project Structure

```text
SplitMate Final/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/       # Reusable UI building blocks (Button, Card, Modal, Avatar)
│   │   ├── features/         # Dialogs and domain modules (ExpenseDialog, SettlementDialog)
│   │   ├── layouts/          # AppShell and navigation layouts
│   │   ├── lib/              # API client, formatting, form validation helpers
│   │   ├── pages/            # Landing, Auth, Dashboard, Groups, GroupDetail, Settlements, Profile
│   │   ├── providers/        # Auth and Theme context providers
│   │   ├── index.css         # Design system tokens and styles
│   │   └── main.jsx          # App entrypoint and route hierarchy
│   ├── .env.example
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── backend/
│   ├── config/               # Database connection logic
│   ├── controllers/          # Business logic handlers (auth, group, expense, settlement, summary)
│   ├── middleware/           # JWT verification and route guards
│   ├── models/               # Mongoose schemas (User, Group, Expense, Settlement)
│   ├── routes/               # API route declarations
│   ├── utils/                # Balance calculations and debt simplification algorithms
│   ├── uploads/              # Storage directory for attachments
│   ├── .env.example
│   ├── package.json
│   ├── server.js             # Express application root
│   └── test_api.js           # Automated end-to-end API test suite
├── .gitignore
└── README.md
```

---

## Installation

### Prerequisites
- Node.js (v18 or newer)
- MongoDB instance running locally (default: `mongodb://localhost:27017`) or a MongoDB Atlas URI

### 1. Clone & Setup Backend
```bash
cd "SplitMate Final/backend"
npm install
cp .env.example .env
```

Configure `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/splitmate
JWT_SECRET=your-secure-jwt-secret-key
```

### 2. Setup Frontend
```bash
cd "../frontend"
npm install
cp .env.example .env
```

Configure `frontend/.env`:
```env
VITE_API_URL=/api
```

---

## Running Locally

### Start Backend Server
```bash
cd backend
npm run dev
# Server runs at http://localhost:5000
```

### Start Frontend Application
```bash
cd frontend
npm run dev
# Vite dev server runs at http://localhost:5173
```

---

## Where Data Is Stored

SplitMate uses **MongoDB** as its persistent database, orchestrated through **Mongoose ODM** on Node.js/Express.

### Data Flow Architecture

```text
Frontend (React 18 / Vite / TanStack Query)
   ↓ HTTP / JSON / Bearer Token
Express API (Node.js REST Controllers)
   ↓ Mongoose ODM (Models & Schema Validation)
MongoDB Database (mongodb://localhost:27017/splitmate)
   ↓
Collections (users, groups, expenses, settlements)
```

### Database Connection & Configuration

- **Database Type**: MongoDB (Document-oriented NoSQL)
- **Database Connection String**: Configured in `backend/.env` via the `MONGO_URI` variable (e.g. `mongodb://localhost:27017/splitmate` or MongoDB Atlas URI in production environments).
- **Database Name**: `splitmate` (extracted from the MongoDB connection path `/splitmate`).
- **Connection Handler**: `backend/config/db.js` using `mongoose.connect(process.env.MONGO_URI)`.

### Collections and Mongoose Models

Every document is stored in specific MongoDB collections created automatically by Mongoose based on the defined schemas:

| Entity | Mongoose Model | MongoDB Collection | Model File Location |
| :--- | :--- | :--- | :--- |
| **Users & Auth** | `User` | `users` | [`backend/models/User.js`](file:///c:/Users/Jainik/Desktop/SplitMate%20Final/backend/models/User.js) |
| **Groups & Circles** | `Group` | `groups` | [`backend/models/Group.js`](file:///c:/Users/Jainik/Desktop/SplitMate%20Final/backend/models/Group.js) |
| **Expenses & Splits** | `Expense` | `expenses` | [`backend/models/Expense.js`](file:///c:/Users/Jainik/Desktop/SplitMate%20Final/backend/models/Expense.js) |
| **Settlements** | `Settlement` | `settlements` | [`backend/models/Settlement.js`](file:///c:/Users/Jainik/Desktop/SplitMate%20Final/backend/models/Settlement.js) |

---

### Detailed Data Locations

1. **User Data & Authentication (`users` collection)**:
   - **Schema**: Defined in [`backend/models/User.js`](file:///c:/Users/Jainik/Desktop/SplitMate%20Final/backend/models/User.js).
   - **Stored Fields**: `name`, `email` (unique, lowercase), `password` (bcrypt salted hash with 12 rounds; never stored or returned in plain text), `avatar`, `avatarColor`, `defaultCurrency` (e.g. `'INR'`), `timezone`, `upiId`, and `createdAt`.
   - **Password Reset Data**: `resetPasswordToken` (cryptographically secure hex token generated by `crypto.randomBytes(32)`) and `resetPasswordExpires` (UTC expiration timestamp; 1-hour lifetime). Both are hidden from default query selection (`select: false`).

2. **Group Data & Memberships (`groups` collection)**:
   - **Schema**: Defined in [`backend/models/Group.js`](file:///c:/Users/Jainik/Desktop/SplitMate%20Final/backend/models/Group.js).
   - **Stored Fields**: `name`, `description`, `currency`, `archived` (boolean), `inviteCode` (unique 6-character alphanumeric string), `createdBy` (ObjectId ref to `User`), and `members` array (each entry contains `user` ObjectId ref to `User`, `role`, `status`, and `joinedAt`).

3. **Expense & Payment Data (`expenses` collection)**:
   - **Schema**: Defined in [`backend/models/Expense.js`](file:///c:/Users/Jainik/Desktop/SplitMate%20Final/backend/models/Expense.js).
   - **Stored Fields**: `group` (ObjectId ref to `Group`), `description` (title/label), `amount` (stored as decimal/number, manipulated in minor units/paise in financial operations), `category` (e.g. `'Food'`, `'Travel'`, `'Home'`), `paidBy` (ObjectId ref to `User`), `date` (Date object), `splitType` (`'equal'`, `'exact'`, or `'percentage'`), and `createdAt`.

4. **Split Data Location**:
   - Split allocations are stored **embedded directly within each `Expense` document** inside the `splits` subdocument array in the `expenses` collection.
   - Each split item contains:
     - `user`: ObjectId referencing the group member in the `users` collection.
     - `amountOwed`: Numeric value representing that individual participant's owed portion of the total expense.

5. **Settlement Data (`settlements` collection)**:
   - **Schema**: Defined in [`backend/models/Settlement.js`](file:///c:/Users/Jainik/Desktop/SplitMate%20Final/backend/models/Settlement.js).
   - **Stored Fields**: `group` (ObjectId ref to `Group`), `from` (ObjectId ref to payer `User`), `to` (ObjectId ref to receiver `User`), `amount` (numeric float), `settledAt` (timestamp), and `status` (`'pending'`, `'sent'`, `'completed'`, `'rejected'`).
   - When recorded as `'completed'`, backend calculations immediately offset member balances and simplify remaining debts.

6. **Uploaded Files and Receipts**:
   - File uploads (receipts, bill images, PDFs) are accepted through `POST /api/attachments/expense/:id`. The storage handler is wired to `backend/uploads/` on the local file system.

---

## API Overview

### Authentication
- `POST /api/auth/signup` - Register new user account
- `POST /api/auth/login` - Authenticate and obtain JWT
- `GET /api/auth/me` - Fetch authenticated user profile
- `PATCH /api/auth/me` - Update profile, currency, or UPI ID
- `POST /api/auth/change-password` - Update account password
- `POST /api/auth/logout` - Invalidate session

### Groups & Members
- `GET /api/groups` - Retrieve user's circles with member counts
- `POST /api/groups` - Create a new group circle
- `GET /api/groups/:groupId` - Get group details and member rosters
- `PATCH /api/groups/:groupId` - Update group settings or currency
- `DELETE /api/groups/:groupId` - Remove group (creator only)
- `POST /api/groups/:groupId/archive` - Archive or restore group
- `POST /api/groups/:groupId/members` - Add member by registered email
- `POST /api/groups/:groupId/members/guest` - Add guest member
- `DELETE /api/groups/:groupId/members/:userId` - Remove member
- `GET /api/groups/invitations/:token/preview` - Preview invitation
- `POST /api/groups/join/:token` - Join group via invite code

### Expenses & Balances
- `GET /api/groups/:groupId/expenses` - List group expenses
- `POST /api/groups/:groupId/expenses` - Create expense (equal, exact, percentage)
- `PUT /api/expenses/:expenseId` - Edit expense details
- `DELETE /api/expenses/:expenseId` - Remove expense
- `GET /api/groups/:groupId/balances` - Calculate balances and simplified debts

### Settlements
- `GET /api/groups/:groupId/settlements` - Retrieve group settlements
- `POST /api/groups/:groupId/settlements` - Record a payment settlement
- `PATCH /api/groups/:groupId/settlements/:settlementId` - Update settlement status

### Dashboard & Analytics
- `GET /api/dashboard` - Aggregated financial metrics, monthly spending, and category breakdown

---

## Testing

An end-to-end integration test is included in the backend directory to verify all API routes, database models, calculations, and JWT authorization flows:

```bash
cd backend
node test_api.js
```

Frontend production bundle verification:
```bash
cd frontend
npm run build
```

---

## Future Improvements

- Socket.io live balance broadcasts upon expense creation.
- OCR receipt scanning and itemized receipt breakdown.
- Multi-currency conversions via live exchange rate APIs.
- Mobile application using React Native sharing the same backend core.
