# Replate Backend - API Documentation

## Authentication Flow

The API now uses **JWT (JSON Web Token)** based authentication. All protected routes require a valid JWT token in the Authorization header.

### Header Format
```
Authorization: Bearer <token>
```

---

## 1. Admin Flow

### Admin Login
- **Endpoint**: `POST /api/admin/login`
- **Body**:
  ```json
  {
    "email": "admin@example.com",
    "password": "password123"
  }
  ```
- **Response**:
  ```json
  {
    "message": "Login successful",
    "user": { "id": 1, "email": "admin@example.com", ... },
    "token": "eyJhbGc...",
    "role": "admin",
    "permissions": ["all"]
  }
  ```

### Admin Permissions
Admin has **ALL permissions** and can:
- View all orders (GET `/api/admin/orders`)
- Update order status (PATCH `/api/admin/orders/:id`)
- Delete orders (DELETE `/api/admin/orders/:id`)

### View All Orders
- **Endpoint**: `GET /api/admin/orders`
- **Authentication**: Required (Admin only)
- **Headers**: `Authorization: Bearer <token>`
- **Response**: List of all orders with user, hotel, and food details

### Update Order Status
- **Endpoint**: `PATCH /api/admin/orders/:id`
- **Authentication**: Required (Admin only)
- **Body**:
  ```json
  {
    "status": "Preparing"
  }
  ```

### Delete Order
- **Endpoint**: `DELETE /api/admin/orders/:id`
- **Authentication**: Required (Admin only)

---

## 2. User Flow

### User Register
- **Endpoint**: `POST /api/users/register`
- **Body**:
  ```json
  {
    "name": "John Doe",
    "email": "user@example.com",
    "password": "password123"
  }
  ```

### User Login
- **Endpoint**: `POST /api/users/login`
- **Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "password123"
  }
  ```
- **Response**:
  ```json
  {
    "message": "Login successful",
    "user": { "id": 1, "name": "John", "email": "user@example.com", ... },
    "token": "eyJhbGc...",
    "role": "user",
    "permissions": ["order_food", "view_orders"]
  }
  ```

### User Permissions
Users can:
- Place an order (POST `/api/orders/place`)
- View their own orders (GET `/api/orders/user/:id`)
- View profile (GET `/api/users/profile`)

### Place Order
- **Endpoint**: `POST /api/orders/place`
- **Authentication**: Required (User only)
- **Body**:
  ```json
  {
    "user_id": 1,
    "food_id": 5,
    "quantity": 2
  }
  ```
- **Note**: Users can only place orders for themselves (user_id must match their token)

### View User Profile
- **Endpoint**: `GET /api/users/profile`
- **Authentication**: Required (User only)

### View User Orders
- **Endpoint**: `GET /api/orders/user/:id`
- **Authentication**: Required (User only)
- **Note**: Users can only view their own orders

---

## 3. Hotel Flow

### Hotel Register
- **Endpoint**: `POST /api/hotels/register`
- **Body**:
  ```json
  {
    "hotel_name": "Hotel ABC",
    "owner_name": "Owner Name",
    "email": "hotel@example.com",
    "password": "password123",
    "address": "123 Main St"
  }
  ```

### Hotel Login
- **Endpoint**: `POST /api/hotels/login`
- **Body**:
  ```json
  {
    "email": "hotel@example.com",
    "password": "password123"
  }
  ```
- **Response**:
  ```json
  {
    "message": "Login successful",
    "hotel": { "id": 1, "hotel_name": "Hotel ABC", ... },
    "token": "eyJhbGc...",
    "role": "hotel",
    "permissions": ["add_food", "manage_food", "view_orders"]
  }
  ```

### Hotel Permissions
Hotels can:
- Add food items (POST `/api/food/add`)
- Update food quantity (PUT `/api/food/update-quantity`)
- Close/mark food as unavailable (PUT `/api/food/close/:id`)
- View their hotel's orders (GET `/api/orders/hotel/:hotel_id`)

### Add Food Item
- **Endpoint**: `POST /api/food/add`
- **Authentication**: Required (Hotel only)
- **Body**:
  ```json
  {
    "hotel_id": 1,
    "food_name": "Biryani",
    "original_price": 300,
    "discounted_price": 250,
    "quantity": 20
  }
  ```
- **Note**: If food already exists, quantity will be updated instead

### Update Food Quantity
- **Endpoint**: `PUT /api/food/update-quantity`
- **Authentication**: Required (Hotel only)
- **Body**:
  ```json
  {
    "food_id": 5,
    "quantity": 15
  }
  ```

### Close/Mark Food Unavailable
- **Endpoint**: `PUT /api/food/close/:id`
- **Authentication**: Required (Hotel only)

### View Hotel's Orders
- **Endpoint**: `GET /api/orders/hotel/:hotel_id`
- **Authentication**: Required (Hotel only)
- **Note**: Hotels can only view their own orders

---

## 4. Public Endpoints (No Authentication)

### Get All Food Items
- **Endpoint**: `GET /api/food`
- **Response**: List of all available food items with hotel info

### Get Food by Hotel
- **Endpoint**: `GET /api/food/hotel/:id`
- **Response**: All food items from a specific hotel

### Get All Hotels
- **Endpoint**: `GET /api/hotels`
- **Response**: List of all hotels

### Test Endpoint
- **Endpoint**: `GET /api/orders/test`
- **Response**: "Orders route working"

---

## Error Codes

| Code | Message | Meaning |
|------|---------|---------|
| 400 | Request body missing | Request body is empty |
| 400 | Invalid credentials | Email or password is wrong |
| 401 | No token provided | Missing Authorization header |
| 403 | Invalid token | Token is expired or malformed |
| 403 | Admin access required | Only admins can access this |
| 403 | User access required | Only users can access this |
| 403 | Hotel access required | Only hotels can access this |
| 500 | Database error | Server-side database issue |

---

## Setup Instructions

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment Variables**
   - Copy `.env.example` to `.env`
   - Update with your database and JWT secret:
   ```
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_db_password
   DB_NAME=replate_db
   JWT_SECRET=your_super_secret_key_change_this
   ```

3. **Start Server**
   ```bash
   npm start
   ```

---

## Token Payload

Each JWT token contains:
```json
{
  "id": 1,
  "email": "user@example.com",
  "role": "user",
  "permissions": ["order_food", "view_orders"],
  "iat": 1234567890,
  "exp": 1234654290
}
```

**Token Duration**: 7 days

---

## Security Notes

1. ✅ JWT tokens expire after 7 days
2. ✅ Passwords are stored directly (⚠️ Consider using bcrypt in production)
3. ✅ Role-based access control (RBAC) is implemented
4. ✅ Admin has all permissions by default
5. ✅ Users can only access their own data
6. ⚠️ Change `JWT_SECRET` in production environment

