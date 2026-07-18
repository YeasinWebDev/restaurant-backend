# Restaurant Backend — Full Schema & Flow Documentation

## 1. Architecture Overview

```
┌─────────────┐     ┌───────────────┐     ┌──────────────┐     ┌────────────┐
│   Client     │────▶│  Express.js   │────▶│  Controllers  │────▶│  Prisma    │
│ (Frontend)   │◀────│  (src/app.js) │◀────│  (src/*.js)   │◀────│  ORM       │
└─────────────┘     └───────────────┘     └──────────────┘     └─────┬──────┘
                                                                      │
                                                               ┌──────▼──────┐
                                                               │  PostgreSQL  │
                                                               └─────────────┘
```

**Tech Stack:** Node.js + Express.js + Prisma ORM + PostgreSQL  
**Auth:** JWT (jsonwebtoken + bcryptjs)  
**Entry:** `src/server.js` → `src/app.js`

---

## 2. Request Flow (API Lifecycle)

```
HTTP Request
    │
    ▼
┌─────────────────────────────────────┐
│  1. Security Middleware              │
│     - helmet()   → security headers │
│     - cors()     → CORS handling    │
│     - morgan()   → request logging  │
│     - express.json() / urlencoded() │
└─────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────┐
│  2. Mounted Routes                  │
│     app.use('/api/v1', routes)      │
│     (Routes not yet implemented)    │
└─────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────┐
│  3. Auth Middleware (JWT Verify)     │
│     - Decode & validate JWT token   │
│     - Attach user to req.user       │
└─────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────┐
│  4. Controllers                     │
│     (Not yet implemented)           │
│     - Validate input                │
│     - Business logic                │
│     - Query DB via Prisma           │
└─────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────┐
│  5. Prisma ORM → PostgreSQL         │
│     - CRUD operations               │
│     - Relations & joins             │
│     - Transaction support           │
└─────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────┐
│  6. Response                        │
│     JSON response sent back         │
│     OR                              │
│     Error Handler (notFound,        │
│     errorHandler)                   │
└─────────────────────────────────────┘
```

---

## 3. Database Schema (20 Models + 9 Enums)

### Models & Relationships (Entity-Relationship Diagram)

```
┌─────────────────────────────────────────────────────────────────────┐
│                           USER DOMAIN                               │
│                                                                     │
│  ┌─────────┐     ┌──────────────────┐     ┌─────────────────────┐  │
│  │   User  │────▶│ CustomerProfile  │     │ EmployeeProfile     │  │
│  │         │     │ - loyaltyPoints  │     │ - designation       │  │
│  │ - role  │     │ - dateOfBirth    │     │ - salary            │  │
│  │ - email │     └──────────────────┘     │ - joiningDate       │  │
│  │ - phone│                               └─────────────────────┘  │
│  └───┬─────┘                                                       │
│      │                                                              │
│      ├──▶ Address (multiple per user)                              │
│      ├──▶ Notification                                              │
│      └──▶ AuditLog                                                  │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                          MENU DOMAIN                                │
│                                                                     │
│  ┌──────────┐     ┌────────────┐     ┌───────────┐                 │
│  │ Category │────▶│ MenuItem   │◀────│  Review   │(customer→item) │
│  │ - name   │     │ - price    │     │ - rating  │                 │
│  │ - slug   │     │ - discount │     └───────────┘                 │
│  └──────────┘     │ - prepTime │                                    │
│                   │ - calories│     ┌───────────┐                 │
│                   │ - featured│────▶│  Favorite  │(customer→item) │
│                   └─────┬──────┘     └───────────┘                 │
│                         │                                           │
│                         │      ┌────────────┐                      │
│                         └──────│ MenuImage  │(multiple images)     │
│                                └────────────┘                      │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                          ORDER DOMAIN                                │
│                                                                     │
│  ┌──────┐     ┌──────────┐     ┌───────────┐     ┌──────────────┐ │
│  │ Cart │────▶│ CartItem │     │   Order   │────▶│  OrderItem   │ │
│  │      │     │ - qty    │     │ - status  │     │ - qty        │ │
│  │      │     │ - note   │     │ - subtotal│     │ - price      │ │
│  └──────┘     └──────────┘     │ - grandTot│     └──────────────┘ │
│                                 │ - discount│                       │
│                       ┌────────│ - tax     │────────┐             │
│                       │        │ - delCharge│       │             │
│                       │        └─────┬──────┘       │             │
│                       ▼              │              ▼             │
│              ┌────────────┐          │     ┌──────────────────┐   │
│              │   Coupon   │          │     │ KitchenTicket    │   │
│              │ - code     │          │     │ - chefId         │   │
│              │ - discount │          │     │ - startedAt      │   │
│              └────────────┘          │     │ - completedAt    │   │
│                                      │     └──────────────────┘   │
│                                      ▼                             │
│                          ┌────────────────────┐                   │
│                          │ OrderStatusHistory │                   │
│                          │ - status (enum)    │                   │
│                          │ - changedBy (user) │                   │
│                          └────────────────────┘                   │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                      PAYMENT DOMAIN                                 │
│                                                                     │
│  ┌─────────┐                                                       │
│  │ Payment │──▶ Order (belongs to)                                  │
│  │ - method│                                                       │
│  │ - amount│     Enums: PaymentMethod { CASH, STRIPE }             │
│  │ - status│            PaymentStatus { PENDING, PAID, FAILED,     │
│  │ - trans │                          REFUNDED }                    │
│  └─────────┘                                                       │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                    RESERVATION DOMAIN                               │
│                                                                     │
│  ┌────────────────┐     ┌──────────────┐                            │
│  │ RestaurantTable│◀────│ Reservation  │──▶ User (customer)         │
│  │ - tableNumber  │     │ - date       │                            │
│  │ - capacity     │     │ - time       │    Enums: TableStatus      │
│  │ - floor        │     │ - guestCount │    { AVAILABLE, RESERVED,  │
│  │ - status       │     │ - specialReq │      OCCUPIED, CLEANING }  │
│  └────────────────┘     └──────────────┘                            │
│                                                                     │
│  * RestaurantTable also has Order[] relation                       │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                      INVENTORY DOMAIN                               │
│                                                                     │
│  ┌──────────┐     ┌──────────────────┐     ┌──────────────┐        │
│  │Ingredient│────▶│ RecipeIngredient │◀────│   MenuItem   │        │
│  │ - name   │     │ - quantity       │     └──────────────┘        │
│  │ - unit   │     └──────────────────┘                              │
│  │ - minStk │                                                       │
│  └────┬─────┘     ┌──────────┐     ┌────────────────┐              │
│       │           │ Supplier │────▶│   Inventory    │              │
│       │           │ - name   │     │ - quantity     │              │
│       │           │ - phone  │     │ - unitCost     │              │
│       │           │ - email  │     │ - lastUpdated  │              │
│       │           └──────────┘     └────────────────┘              │
│       │                                                            │
│       └──────────▶ StockMovement                                    │
│                   - type { PURCHASE, SALE, WASTE, ADJUSTMENT }     │
│                   - quantity                                        │
│                   - remarks                                         │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 4. Enums Reference

| Enum | Values |
|------|--------|
| **Role** | CUSTOMER, WAITER, CHEF, CASHIER, MANAGER, ADMIN |
| **OrderStatus** | PENDING → CONFIRMED → PREPARING → READY → SERVED → COMPLETED, CANCELLED |
| **ReservationStatus** | PENDING → CONFIRMED → SEATED → COMPLETED, CANCELLED |
| **PaymentStatus** | PENDING, PAID, FAILED, REFUNDED |
| **PaymentMethod** | CASH, STRIPE |
| **TableStatus** | AVAILABLE, RESERVED, OCCUPIED, CLEANING |
| **StockTransaction** | PURCHASE, SALE, WASTE, ADJUSTMENT |

---

## 5. Complete Model Summary

| # | Model | Table Name | Key Fields | Relations |
|---|-------|-----------|------------|-----------|
| 1 | **User** | `users` | id, full_name, email, phone, password, role | → CustomerProfile, EmployeeProfile, Address, Cart, Order, Reservation, Review, Favorite, Notification, KitchenTicket, AuditLog |
| 2 | **CustomerProfile** | `customer_profiles` | id, user_id, loyalty_points | → User |
| 3 | **EmployeeProfile** | `employee_profiles` | id, user_id, designation, salary, shift | → User |
| 4 | **Address** | `addresses` | id, user_id, label, address_line, city, postal_code, lat/lng, is_default | → User |
| 5 | **Notification** | `notifications` | id, user_id, title, message, is_read | → User |
| 6 | **AuditLog** | `audit_logs` | id, user_id, action, table_name, record_id | → User |
| 7 | **Category** | `categories` | id, name, slug, image, description | → MenuItem[] |
| 8 | **MenuItem** | `menu_items` | id, category_id, name, slug, price, discount, prep_time, calories, is_available, featured | → Category, MenuImage, OrderItem, RecipeIngredient, Review, Favorite, CartItem |
| 9 | **MenuImage** | `menu_images` | id, menu_item_id, image_url | → MenuItem |
| 10 | **Review** | `reviews` | id, customer_id, menu_item_id, rating, review | → User, MenuItem |
| 11 | **Favorite** | `favorites` | id, customer_id, menu_item_id *(unique pair)* | → User, MenuItem |
| 12 | **Cart** | `carts` | id, customer_id | → User, CartItem[] |
| 13 | **CartItem** | `cart_items` | id, cart_id, menu_item_id, quantity, special_note | → Cart, MenuItem |
| 14 | **Coupon** | `coupons` | id, code, discount_type, discount_value, min_order, max_discount, expires_at, active | → Order[] |
| 15 | **Order** | `orders` | id, customer_id, table_id, coupon_id, order_number, subtotal, discount, tax, delivery_charge, grand_total, status, payment_status | → User, RestaurantTable, Coupon, OrderItem[], OrderStatusHistory[], KitchenTicket[], Payment[] |
| 16 | **OrderItem** | `order_items` | id, order_id, menu_item_id, quantity, price, note | → Order, MenuItem |
| 17 | **OrderStatusHistory** | `order_status_history` | id, order_id, status, changed_by | → Order, User |
| 18 | **KitchenTicket** | `kitchen_tickets` | id, order_id, chef_id, started_at, completed_at | → Order, User |
| 19 | **Payment** | `payments` | id, order_id, transaction_id, method, amount, status, paid_at | → Order |
| 20 | **RestaurantTable** | `restaurant_tables` | id, table_number, capacity, floor, status | → Reservation[], Order[] |
| 21 | **Reservation** | `reservations` | id, customer_id, table_id, reservation_date, reservation_time, guest_count, special_request, status | → User, RestaurantTable |
| 22 | **Ingredient** | `ingredients` | id, name, unit, minimum_stock | → RecipeIngredient[], Inventory[], StockMovement[] |
| 23 | **RecipeIngredient** | `recipe_ingredients` | id, menu_item_id, ingredient_id, quantity | → MenuItem, Ingredient |
| 24 | **Supplier** | `suppliers` | id, name, phone, email, address | → Inventory[] |
| 25 | **Inventory** | `inventory` | id, ingredient_id, supplier_id, quantity, unit_cost, last_updated | → Ingredient, Supplier |
| 26 | **StockMovement** | `stock_movements` | id, ingredient_id, type, quantity, remarks | → Ingredient |

---

## 6. Current Implementation Status

| Layer | Status |
|-------|--------|
| **Prisma Schema** ✅ | All 26 models + 9 enums fully defined with relations |
| **Prisma Config** ✅ | `prisma.config.ts` with PostgreSQL datasource, multi-file schema |
| **Seed Script** ✅ | Creates admin user, 4 categories, 10 menu items |
| **Express App** ✅ | Middleware stack, route mounting, error handlers setup |
| **Prisma Client** ✅ | Singleton at `src/config/prisma.js` |
| **Routes** ❌ | `src/routes/` — directory exists but empty |
| **Controllers** ❌ | `src/controllers/` — directory exists but empty |
| **Middlewares** ❌ | `src/middlewares/` — referenced by `app.js` but files missing |
| **Auth Logic** ❌ | JWT + bcrypt in deps, but no implementation yet |

---

## 7. Key Business Flows (Proposed)

### 7.1 Order Lifecycle
```
Cart & Checkout:
  User browses menu → adds items to Cart → CartItem created
  → Checkout creates Order (PENDING) & OrderItems
  → Payment processed → Order.paymentStatus = PAID
  → Order.status = CONFIRMED

Kitchen:
  Order.status = PREPARING → KitchenTicket created
  → Ticket assigned to chef → startedAt timestamped
  → Food ready → completedAt timestamped → Order.status = READY

Service:
  Order.status = SERVED → Customer receives food
  → Order.status = COMPLETED → Payment finalized
```

### 7.2 Reservation Flow
```
Customer books table → Reservation created (PENDING)
  → Admin confirms → Reservation.status = CONFIRMED
  → Guest arrives → Table.status = OCCUPIED, Reservation = SEATED
  → Meal completed → Reservation = COMPLETED, Table = CLEANING → AVAILABLE
```

### 7.3 Inventory Flow
```
Recipe Requirements:
  MenuItem → RecipeIngredient (links item → ingredient)
  → Inventory tracks stock levels with minimum thresholds

Stock Movements:
  Purchase from Supplier → StockMovement (PURCHASE) → Inventory +
  Sale through Order → StockMovement (SALE) → Inventory -
  Wastage/Damage → StockMovement (WASTE) → Inventory -
  Manual counts → StockMovement (ADJUSTMENT)
```

### 7.4 Payment Flow
```
Order completed → Payment created (PENDING)
  → Cash: collect payment → mark PAID
  → Stripe: process via Stripe API → success → mark PAID
  → Failure → mark FAILED (retry or alternate method)
  → Refund → mark REFUNDED
```

---

## 8. Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:password@localhost:5432/restaurant_db` |
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment mode | `development` |
| `JWT_SECRET` | JWT signing secret | — |
| `JWT_EXPIRES_IN` | Token expiration | `7d` |

---

## 9. Available Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Run production server |
| `npm run dev` | Run dev server with nodemon |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run prisma:migrate` | Run database migrations |
| `npm run prisma:studio` | Open Prisma Studio GUI |
| `npm run prisma:seed` | Seed database with initial data |

---

## 10. Project Structure

```
restaurant_backend/
├── .env.example
├── .gitignore
├── package.json
├── prisma.config.ts
├── prisma/
│   ├── seed.js                          # Database seeder
│   └── schema/                          # Multi-file Prisma schemas
│       ├── base.prisma                  # Generator + datasource
│       ├── enums.prisma                 # All enums
│       ├── user.prisma                  # User, profiles, addresses, notifications, audit
│       ├── menu.prisma                  # Category, MenuItem, images, reviews, favorites
│       ├── order.prisma                 # Cart, CartItem, Order, OrderItem, Coupon, Kitchen
│       ├── payment.prisma               # Payment
│       ├── reservation.prisma           # RestaurantTable, Reservation
│       └── inventory.prisma             # Ingredient, Recipe, Supplier, Stock
└── src/
    ├── server.js                        # Entry point
    ├── app.js                           # Express app setup
    ├── config/
    │   └── prisma.js                    # PrismaClient singleton
    ├── controllers/                     # ❌ Empty (to be implemented)
    ├── routes/                          # ❌ Empty (to be implemented)
    └── middlewares/                     # ❌ Empty (to be implemented)