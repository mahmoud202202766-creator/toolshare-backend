# ToolShare Backend

A RESTful backend API for **ToolShare**, a tool rental platform that allows users to list tools, rent tools from other users, manage bookings, submit reviews, and process payments.

## Features

- **Authentication & Authorization**
  - User registration and login.
  - JWT access tokens.
  - Refresh token management.
  - Protected API routes.

- **Tools Management**
  - Create and manage tool listings.
  - Browse available tools.
  - Search and filter tools.
  - Activate, deactivate, update, and delete listings.

- **Booking Management**
  - Create rental bookings.
  - Manage incoming and outgoing bookings.
  - Accept or reject booking requests.
  - Prevent overlapping accepted bookings.
  - Cancel eligible bookings.
  - Complete bookings after successful payment and the rental end date.

- **Reviews**
  - Submit reviews for completed bookings.
  - Retrieve reviews for specific tools.
  - Validate review ownership and prevent duplicate reviews.

- **Owner Dashboard**
  - Access owner-related dashboard information.

- **Notifications**
  - Create booking-related notifications.
  - Retrieve notifications.
  - Mark notifications as read.
  - Delete notifications.

- **Payment Integration**
  - Paymob integration.
  - Payment creation for accepted bookings.
  - Payment status tracking.
  - Webhook handling and HMAC verification.
  - Duplicate webhook protection.

## Tech Stack

- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Tokens (JWT)
- bcrypt
- Paymob

## Project Structure

```text
toolshare-backend/
├── config/
├── controllers/
├── middleware/
├── models/
├── routes/
├── services/
├── utils/
├── app.js
├── server.js
├── package.json
└── .env
```

## Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB database
- Paymob account for payment integration

### 1. Clone the Repository

```bash
git clone https://github.com/mahmoud202202766-creator/toolshare-backend.git
cd toolshare-backend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory:

```env
PORT=5000

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret
REFRESH_TOKEN_SECRET=your_refresh_token_secret

PAYMOB_API_KEY=your_paymob_api_key
PAYMOB_PUBLIC_KEY=your_paymob_public_key
PAYMOB_SECRET_KEY=your_paymob_secret_key
PAYMOB_HMAC_SECRET=your_paymob_hmac_secret
PAYMOB_INTEGRATION_ID=your_paymob_integration_id
PAYMOB_CURRENCY=EGP
PAYMOB_NOTIFICATION_URL=your_notification_webhook_url
```

Replace all placeholder values with your own credentials.

**Security:** Never commit your `.env` file or expose API keys, database credentials, JWT secrets, or payment credentials.

### 4. Run the Application

Development mode:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

The server runs on:

```text
http://localhost:5000
```

Root endpoint:

```http
GET /
```

## API Routes

| Base Route         | Description                                |
| ------------------ | ------------------------------------------ |
| `/auth`            | User authentication and account operations |
| `/tools`           | Tool listings management                   |
| `/bookings`        | Booking operations                         |
| `/reviews`         | Tool reviews                               |
| `/owner/dashboard` | Owner dashboard                            |
| `/notifications`   | User notifications                         |
| `/payments`        | Payment operations                         |

## Payment Integration

ToolShare uses **Paymob** to process booking payments.

The payment workflow includes:

1. A renter creates a booking.
2. The tool owner accepts the booking.
3. The renter initiates payment.
4. Paymob processes the payment.
5. The backend verifies payment notifications using HMAC.
6. The payment status is updated in MongoDB.

Paymob test credentials can be used during development to test the payment workflow without making real charges.

## Security

- Password hashing using bcrypt.
- JWT-based authentication.
- Refresh token management.
- Protected routes and authorization checks.
- Environment variables for sensitive credentials.
- Paymob webhook HMAC verification.
- Payment validation and duplicate notification protection.

## Author

**Mahmoud Elsayed**

GitHub: [mahmoud202202766-creator](https://github.com/mahmoud202202766-creator)

Repository: [toolshare-backend](https://github.com/mahmoud202202766-creator/toolshare-backend)
