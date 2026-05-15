# Admin Flow & Login Fix - Summary of Changes

## Overview
Fixed and implemented a complete authentication and authorization system with JWT tokens and role-based access control (RBAC). Admins now have all permissions, users can only access their own data, and hotels can manage their food items.

---

## Changes Made

### 1. **Package.json** - Added JWT Support
- ✅ Added `jsonwebtoken` ^9.0.0 dependency for secure token generation and verification

### 2. **New: Middleware Layer** (`middleware/authMiddleware.js`)
Created authentication and authorization middleware:
- ✅ `verifyToken` - Validates JWT tokens from requests
- ✅ `adminOnly` - Restricts access to admins only
- ✅ `hotelOnly` - Restricts access to hotels only
- ✅ `userOnly` - Restricts access to regular users only

### 3. **Admin Routes** (`routes/adminRoutes.js`) - Complete Overhaul
**Enhanced Login**:
- ✅ JWT token generation on successful login
- ✅ Returns role and permissions in response
- ✅ Admin has **"all" permissions** by default

**New Protected Endpoints**:
- ✅ `GET /api/admin/orders` - View all orders (Admin only)
- ✅ `PATCH /api/admin/orders/:id` - Update order status (Admin only)
- ✅ `DELETE /api/admin/orders/:id` - Delete orders (Admin only)

**Bug Fixes**:
- ✅ Fixed SQL JOIN - Changed from `food` to `food_items` table
- ✅ Fixed JOIN with `hotels` - Changed from `hotels.name` to `hotels.hotel_name`

### 4. **User Routes** (`routes/userRoutes.js`) - Authentication Added
**Enhanced Login**:
- ✅ JWT token generation on successful login
- ✅ Returns role and permissions: `["order_food", "view_orders"]`

**New Protected Endpoints**:
- ✅ `GET /api/users/profile` - Get user profile (User only)

**Authentication**:
- ✅ Protected endpoints require valid JWT token

### 5. **Hotel Routes** (`routes/hotelRoutes.js`) - Authentication Added
**Enhanced Login**:
- ✅ JWT token generation on successful login
- ✅ Returns role and permissions: `["add_food", "manage_food", "view_orders"]`

**Authentication**:
- ✅ Added middleware imports for future protection

### 6. **Food Routes** (`routes/foodRoutes.js`) - Authentication & Authorization
**Protected Endpoints**:
- ✅ `POST /api/food/add` - Requires hotel authentication and ownership verification
- ✅ `PUT /api/food/update-quantity` - Requires hotel authentication
- ✅ `PUT /api/food/close/:id` - Requires hotel authentication

**Security**:
- ✅ Hotels can only add food to their own hotel (ownership check)

### 7. **Order Routes** (`routes/orderRoutes.js`) - Complete Rewrite
**Cleaned Up**:
- ✅ Removed 5+ duplicate route definitions
- ✅ Removed malformed code

**Protected Endpoints**:
- ✅ `POST /api/orders/place` - User only (ownership verification)
- ✅ `GET /api/orders/user/:id` - User only (privacy check)
- ✅ `GET /api/orders/hotel/:hotel_id` - Hotel only (ownership check)
- ✅ `PUT /api/orders/status/:id` - Any authenticated user
- ✅ `GET /api/orders/test` - Public test endpoint

**Security Features**:
- ✅ Users can only place orders for themselves
- ✅ Users can only view their own orders
- ✅ Hotels can only view their own orders
- ✅ Status validation (only allowing: Placed, Preparing, Ready, Delivered, Cancelled)

### 8. **Environment Configuration** (`.env.example`)
Added template for required environment variables:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=replate_db
PORT=5000
JWT_SECRET=your_super_secret_key_change_this_in_production
```

### 9. **API Documentation** (`API_DOCUMENTATION.md`)
- ✅ Complete API reference with all endpoints
- ✅ Authentication flow documentation
- ✅ Admin, User, and Hotel role documentation
- ✅ Permission matrix
- ✅ Error codes and meanings
- ✅ Setup instructions
- ✅ Security notes

---

## Permission Matrix

| Endpoint | Admin | Hotel | User | Public |
|----------|-------|-------|------|--------|
| Admin Login | ✅ | ❌ | ❌ | ✅ |
| View All Orders | ✅ | ❌ | ❌ | ❌ |
| Update Order Status | ✅ | ❌ | ❌ | ❌ |
| Delete Orders | ✅ | ❌ | ❌ | ❌ |
| User Login | ❌ | ❌ | ✅ | ✅ |
| User Register | ❌ | ❌ | ✅ | ✅ |
| View Profile | ❌ | ❌ | ✅ | ❌ |
| Place Order | ❌ | ❌ | ✅ | ❌ |
| View My Orders | ❌ | ❌ | ✅ | ❌ |
| Hotel Login | ❌ | ✅ | ❌ | ✅ |
| Hotel Register | ❌ | ✅ | ❌ | ✅ |
| Add Food | ❌ | ✅ | ❌ | ❌ |
| Update Food Quantity | ❌ | ✅ | ❌ | ❌ |
| Close Food Item | ❌ | ✅ | ❌ | ❌ |
| View Hotel Orders | ❌ | ✅ | ❌ | ❌ |
| View All Food | ✅ | ✅ | ✅ | ✅ |
| View Food by Hotel | ✅ | ✅ | ✅ | ✅ |
| Get All Hotels | ✅ | ✅ | ✅ | ✅ |

---

## Admin Permissions

**Admin has full access (`permissions: ["all"]`)** to:
1. View all orders in the system
2. Update any order status
3. Delete any order
4. Implicitly can access user and hotel endpoints

---

## How to Use

### Step 1: Setup Environment
```bash
cp .env.example .env
# Edit .env with your configuration
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Start Server
```bash
npm start
```

### Step 4: Admin Login Example
```bash
POST /api/admin/login
Content-Type: application/json

{
  "email": "admin@example.com",
  "password": "admin_password"
}
```

**Response**:
```json
{
  "message": "Login successful",
  "user": { "id": 1, "email": "admin@example.com", ... },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "role": "admin",
  "permissions": ["all"]
}
```

### Step 5: Use Token for Protected Routes
```bash
GET /api/admin/orders
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Security Improvements

✅ **JWT-based Authentication** - Stateless, scalable authentication
✅ **Role-Based Access Control (RBAC)** - Fine-grained permission control
✅ **Token Expiration** - Tokens expire after 7 days
✅ **Ownership Verification** - Users can't access others' data
✅ **Status Validation** - Only allowed order statuses are accepted
✅ **Admin All Permissions** - Admins can perform all operations

---

## ⚠️ TODO: For Production

1. **Hash Passwords** - Use bcrypt instead of plaintext passwords
2. **Refresh Tokens** - Implement refresh token rotation
3. **Rate Limiting** - Add rate limiting to prevent abuse
4. **HTTPS Only** - Enforce HTTPS in production
5. **JWT Secret Management** - Use secure secret management (e.g., AWS Secrets Manager)
6. **Input Validation** - Add comprehensive input validation
7. **Logging & Monitoring** - Add security audit logs
8. **CORS Configuration** - Restrict CORS to specific domains

---

## Testing Checklist

- [ ] Admin can login and get all permissions
- [ ] Admin can view all orders
- [ ] Admin can update order status
- [ ] Admin can delete orders
- [ ] User can register and login
- [ ] User cannot access admin endpoints
- [ ] User can only view their own orders
- [ ] User cannot view other users' orders
- [ ] Hotel can login and add food
- [ ] Hotel can only view their own orders
- [ ] Invalid token returns 403 error
- [ ] Expired token returns 403 error
- [ ] Missing token returns 401 error

