# 🛒 Multi-Vendor Marketplace

A full-stack e-commerce marketplace built with **React, TypeScript, Node.js, Express, and MongoDB**. The platform enables customers to shop from multiple sellers, sellers to manage their storefronts and products, and administrators to oversee marketplace operations.

The project is designed as a modular monolith with role-based access control, inventory reservation, order management, payment integration, product moderation, and marketplace administration.

---

## ✨ Overview

The marketplace supports three primary roles:

- **Customer** — discovers products, shops, manages their cart and wishlist, and places orders.
- **Seller** — creates a storefront, manages products and inventory, and handles customer orders.
- **Administrator** — manages sellers, moderates products, oversees users, and monitors marketplace operations.

---

## 👤 Customer Features

Customers can use the marketplace to discover and purchase products.

### Shopping
- Browse approved marketplace products.
- Explore product categories.
- View product details, prices, descriptions, and available product images.
- Search for products.
- Manage a personal wishlist.
- Add products to the shopping cart.
- Update cart quantities or remove products.
- Proceed through checkout.

### Orders & Account
- Place orders from marketplace sellers.
- View order history.
- Access order information.
- Manage their authenticated account.

### Customer Workflow

```text
Register / Login
      ↓
Browse Products
      ↓
View Product Details
      ↓
Add to Wishlist / Cart
      ↓
Checkout
      ↓
Payment
      ↓
Order Confirmation
      ↓
Track Order / Request Return
```

---

## 🏪 Seller Features

Sellers can apply to become marketplace vendors and manage their business after approval.

### Seller Onboarding
- Submit a seller application.
- Provide store name, description and business contact information.
- Submit business address details.
- Track application approval status.
- Access seller functionality after administrator approval.

### Product Management
- Create new products.
- Add product name, description, brand and SKU.
- Assign products to categories.
- Set MRP and selling price.
- Manage product stock quantity.
- Upload and associate product media.
- Edit product details.
- Submit products for administrator approval.
- View product approval status.

### Inventory & Orders
- Manage product inventory.
- View orders associated with the seller.
- Participate in the marketplace order and fulfillment workflow.
- Access shipping-related functionality.

### Seller Workflow

```text
Register / Login
      ↓
Apply to Become a Seller
      ↓
Admin Reviews Application
      ↓
Seller Account Approved
      ↓
Create Products
      ↓
Submit Products for Approval
      ↓
Admin Approves Products
      ↓
Products Become Available
      ↓
Receive Orders
      ↓
Fulfillment & Shipping
```

---

## 🛡️ Administrator Features

Administrators oversee marketplace operations and maintain marketplace quality and security.

### Seller Management
- View seller applications.
- Review seller details.
- Approve or reject seller applications.
- Suspend or manage seller status.
- Control seller access to marketplace functionality.

### Product Moderation
- View products awaiting approval.
- Review product information.
- Approve products for public listing.
- Reject products.
- Manage product moderation status.

### User Management
- View and manage user accounts.
- Manage account statuses.
- Restrict accounts when necessary.

### Marketplace Oversight
- Access administrative analytics.
- Monitor marketplace operations.
- Review audit-log records for administrative actions.
- Manage marketplace-related operational workflows.

### Administrator Workflow

```text
Admin Login
     ↓
Admin Dashboard
     ↓
Review Seller Applications
     ↓
Approve / Reject Sellers
     ↓
Review Submitted Products
     ↓
Approve / Reject Products
     ↓
Manage Users & Sellers
     ↓
Monitor Orders, Returns & Analytics
```

---

## 📦 Marketplace Product Lifecycle

Products are not automatically published when sellers create them. The marketplace uses an approval workflow.

```text
DRAFT
  ↓
PENDING_APPROVAL
  ↓
ADMIN REVIEW
  ├── APPROVED → Public Marketplace
  ├── REJECTED → Seller Revises & Resubmits
  └── SUSPENDED → Temporarily Removed
```

Only approved and active products should be available for normal public shopping.

---

## 🛍️ Order & Inventory Workflow

The marketplace is designed to support inventory reservation and order processing.

```text
Customer Adds Product to Cart
          ↓
Checkout
          ↓
Inventory Availability Check
          ↓
Inventory Reservation
          ↓
Order Creation
          ↓
Payment Processing
          ↓
Order Confirmation
          ↓
Seller Fulfillment
          ↓
Shipping & Delivery
          ↓
Return / Refund Workflow (when applicable)
```

Inventory reservation expiry is handled by a background scheduler to release expired reservations and help prevent stock from remaining reserved indefinitely.

---

## 💳 Payments

The payment module integrates with **Stripe**.

Features include:
- Payment initiation.
- Payment status tracking.
- Payment records associated with orders.
- Webhook event handling.
- Support for testing with Stripe test-mode credentials.

> Payment integration requires Stripe credentials and webhook configuration. Production payment processing must be configured separately.

---

## 📦 Shipping & Returns

The platform includes modules for shipping and return workflows.

### Shipping
- Shipment-related records.
- Shipment management.
- Shipping status updates.
- Order fulfillment workflow.

### Returns
- Return request management.
- Return processing workflow.
- Return status tracking.
- Integration with order-related operations.

---

## ❤️ Wishlist & Cart

### Cart
- Add products.
- Update product quantities.
- Remove individual products.
- Clear cart.
- Retrieve current cart contents.

### Wishlist
- Add products to wishlist.
- View wishlist products.
- Remove products.
- Clear wishlist.

---

## 🔔 Other Marketplace Modules

The backend is organized into modular domains:

| Module | Purpose |
|---|---|
| Authentication | Login, registration, JWT access and refresh tokens |
| Users | User profiles and account management |
| Sellers | Seller applications and profiles |
| Products | Product management and moderation |
| Categories | Product categorization |
| Media | Media upload and access management |
| Cart | Shopping cart operations |
| Wishlist | Saved products |
| Inventory | Stock management and reservations |
| Orders | Order creation and management |
| Payments | Payment processing and webhook handling |
| Shipping | Shipment management |
| Returns | Return workflows |
| Reviews | Product reviews |
| Coupons | Discount codes and coupon usage |
| Notifications | Notification management |
| Analytics | Marketplace analytics |
| Search | Product search |
| Admin | Marketplace administration and moderation |
| Audit Logs | Records of administrative operations |

---

## 🧰 Technology Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Context API

### Backend
- Node.js
- Express
- TypeScript
- REST API architecture

### Database
- MongoDB
- Mongoose

### Authentication & Security
- JWT access tokens
- Refresh tokens
- Password hashing with bcrypt
- Role-based authorization
- Protected routes
- Input validation

### Cloud & Integrations
- AWS S3 — media storage and presigned uploads
- Stripe — payment integration
- Nodemailer — email infrastructure
- Node Cron — scheduled inventory reservation expiry processing

---

## 🏗️ Architecture

The project follows a modular monolithic architecture.

```text
                 ┌──────────────────────────┐
                 │      React Frontend      │
                 │     TypeScript + Vite    │
                 └────────────┬─────────────┘
                              │ REST API
                              ▼
                 ┌──────────────────────────┐
                 │     Express Backend      │
                 │       TypeScript         │
                 └────────────┬─────────────┘
                              │
         ┌────────────────────┼─────────────────────┐
         ▼                    ▼                     ▼
   Authentication         Marketplace           Operations
   & Authorization        Modules                Modules
         │                    │                     │
         └────────────────────┼─────────────────────┘
                              ▼
                 ┌──────────────────────────┐
                 │       MongoDB            │
                 │   Mongoose Models        │
                 └──────────────────────────┘

External integrations:
AWS S3 | Stripe | Email Infrastructure
```

---

## 📁 Project Structure

```text
multi-vendor-marketplace/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── modules/
│   │   │   ├── admin/
│   │   │   ├── analytics/
│   │   │   ├── auth/
│   │   │   ├── cart/
│   │   │   ├── categories/
│   │   │   ├── coupons/
│   │   │   ├── inventory/
│   │   │   ├── media/
│   │   │   ├── notifications/
│   │   │   ├── orders/
│   │   │   ├── payments/
│   │   │   ├── products/
│   │   │   ├── returns/
│   │   │   ├── reviews/
│   │   │   ├── search/
│   │   │   ├── sellers/
│   │   │   ├── shipping/
│   │   │   ├── users/
│   │   │   └── wishlist/
│   │   ├── scripts/
│   │   └── server.ts
│   │
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB database
- AWS account (for S3 media functionality)
- Stripe account (for payment testing)

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/multi-vendor-marketplace.git
cd multi-vendor-marketplace
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure backend environment

Create a `.env` file inside the backend directory using the environment configuration documented in `backend/.env.example`.

```bash
cp .env.example .env
```

Fill in your own credentials. Never commit your real environment file.

### 4. Start the backend

```bash
npm run dev
```

### 5. Install frontend dependencies

Open a separate terminal:

```bash
cd frontend
npm install
```

### 6. Configure frontend environment

Create the frontend `.env` file based on `frontend/.env.example`.

### 7. Start the frontend

```bash
npm run dev
```

Open the local URL provided by Vite, normally:

```text
http://localhost:5173
```

Backend development server:

```text
http://localhost:5000
```

---

## 🔐 Environment Variables

Configuration files are intentionally excluded from version control.

Example environment files are provided for reference:

- `backend/.env.example`
- `frontend/.env.example`

Configure your own MongoDB, JWT, AWS, Stripe, email, and frontend API settings as applicable.

**Never commit real credentials, API keys, database URIs, access tokens, or secret keys.**

---

## 🧪 Project Status

The project is actively being developed and tested.

| Area | Status |
|---|---|
| Backend module development | Implemented across major marketplace modules |
| Authentication | Implemented using email/password and JWT |
| Seller application workflow | Implemented |
| Seller approval workflow | Implemented |
| Product management | Implemented |
| Product moderation | Implemented |
| Cart & wishlist APIs | Implemented |
| Inventory reservation | Implemented |
| Orders | Implemented |
| Payments | Stripe integration implemented |
| Shipping & returns | Backend modules implemented |
| Reviews & coupons | Backend modules implemented |
| Notifications | Backend module implemented |
| Search & analytics | Backend modules implemented |
| Frontend | Under development and integration testing |
| AWS media integration | Configuration and testing pending |
| Redis | Planned |
| Production deployment | Planned |

Feature implementation does not necessarily mean every workflow has completed end-to-end testing.

---

## 🗺️ Roadmap

- [ ] Complete frontend integration testing
- [ ] Improve customer, seller and admin dashboard experiences
- [ ] Complete end-to-end checkout and payment testing
- [ ] Complete AWS S3 upload testing
- [ ] Integrate Redis for caching and performance improvements
- [ ] Improve search and filtering
- [ ] Add automated testing
- [ ] Add deployment configuration
- [ ] Deploy backend and frontend
- [ ] Configure production domain and HTTPS
- [ ] Complete production security review

---

## 🔒 Security Practices

- Environment variables for secrets and configuration
- Password hashing
- JWT authentication
- Role-based authorization
- Protected administrative operations
- Input validation
- Product moderation before public listing
- Inventory validation and reservation
- Git ignore rules for environment files

---

## 👨‍💻 Development

The project is developed as a modular monolith to keep the initial architecture straightforward while maintaining separation between business domains.

Individual modules contain their own routes, controllers, services, models, types, and validation where applicable.

---

## 📄 License

License details will be added before the project is made publicly available.

---

## ⭐ About

A full-stack marketplace project exploring real-world e-commerce workflows, multi-role access control, seller onboarding, product moderation, inventory reservation, order management, payment integration, and marketplace administration.
