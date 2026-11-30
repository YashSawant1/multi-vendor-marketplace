# Marketly — Multi-vendor marketplace

This project contains the supplied Express/Mongoose backend and a new React + TypeScript + Tailwind frontend connected to the backend routes.

## Project layout

- `backend/` — Node.js, Express 5, TypeScript, MongoDB/Mongoose, Stripe Checkout, S3 media uploads.
- `frontend/` — React, TypeScript, Vite, Tailwind CSS, React Router, Axios.

## Requirements

- Node.js 20+ (recommended)
- MongoDB replica set or MongoDB Atlas. The inventory/payment flows use MongoDB transactions.
- Stripe test account for checkout.
- AWS S3 bucket and CloudFront/public base URL for product images and uploads (configure when enabling media uploads).

## 1. Configure backend

```bash
cd backend
copy .env.example .env
npm install
```

Edit `backend/.env`:
- Set `MONGODB_URI`.
- Set `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` to independent random values of at least 32 characters.
- Set Stripe test keys and webhook secret to enable checkout.
- Set AWS values to enable media upload functionality.
- Set `FRONTEND_URL=http://localhost:5173`.

Start the backend:

```bash
npm run dev
```

Backend URL: `http://localhost:5000`
Health check: `http://localhost:5000/api/health`

## 2. Configure frontend

Open another terminal:

```bash
cd frontend
copy .env.example .env
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

Set `VITE_S3_PUBLIC_BASE_URL` to the same public CloudFront base URL used by the backend.

## Create the first administrator

Set `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 12 characters), and optional `ADMIN_NAME` in `backend/.env`, then run this once:

```bash
cd backend
npm run seed:admin
```

Remove the admin password from `.env` after creating the account. Admin registration is intentionally not exposed publicly.

## Main customer flows

1. Register or sign in.
2. Browse/search approved products.
3. Add products to cart.
4. Enter a delivery address and create an order.
5. Continue to Stripe Checkout (test mode).
6. View order status under My Orders.

## Seller flow

1. Register as a customer.
2. Submit a seller application.
3. Admin reviews the application.
4. Once approved, sign in again to refresh the role and access Seller Studio.
5. Create draft products and submit them for moderation.

## Admin flow

The first administrator must be provisioned securely in MongoDB (do not expose a public admin-registration endpoint). Admin can review seller applications and product submissions from `/admin`.

## Important configuration notes

- Never commit `.env` files or cloud/payment credentials.
- Configure Stripe webhook endpoint as `POST /api/payments/webhook` and use the matching signing secret.
- MongoDB transactions require a replica set; a standalone local MongoDB server will not support all reservation/order operations.
- Configure S3 bucket CORS to allow browser `PUT` requests from `http://localhost:5173`, and configure bucket/CloudFront access policies appropriately.
- Shipping fee and tax are currently placeholders (`0`) in the supplied order service; integrate jurisdiction-aware tax/shipping calculations before production.
- The frontend currently uses public CloudFront URLs for public product media. Private media should be accessed via the authenticated media-access endpoint.
- Before production, perform security review, payment webhook/reconciliation testing, database backup setup, rate limiting, email verification, and end-to-end testing.

## Existing backend notes

The backend preserves the uploaded module structure and API routes. Seller accounts can also use customer cart, wishlist, order and payment routes. Stripe client creation is lazy so the backend can start without Stripe configured; checkout requires a valid Stripe test key.
