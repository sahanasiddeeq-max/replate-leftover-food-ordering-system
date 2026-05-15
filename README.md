# Replate Backend

A Node.js backend for the Replate food ordering system with JWT authentication and role-based access control.

## Features

- **JWT Authentication** - Secure token-based authentication
- **Role-based Access Control** - Admin, User, and Hotel roles
- **Order Management** - Complete food ordering system
- **Admin Dashboard** - Full system administration
- **MySQL Database** - Relational data storage

## Setup

### Prerequisites
- Node.js (v14+)
- MySQL Server
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd replate-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   - Copy `.env.example` to `.env`
   - Update database credentials in `.env`:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=replate_db
   PORT=5000
   JWT_SECRET=your_super_secret_key_change_this_in_production
   ```

5. **Hash Existing Passwords** (if upgrading existing database)
   ```bash
   npm run hash-passwords
   ```
   This converts any plain text passwords to secure bcrypt hashes.

6. **Seed Admin User** (optional)
   ```bash
   npm run seed-admin
   ```
   This creates an additional admin user with:
   - Name: `System Administrator`
   - Email: `admin@replate.com`
   - Password: `admin123` (hashed and stored securely)

## Running the Application

### Development (with auto-restart)
```bash
npm run dev
```
Server runs on `http://localhost:5000` with automatic restarts on file changes.

### Production
```bash
npm start
```
Server runs on `http://localhost:5000`

### API Endpoints

#### Auth Routes (`/api/auth`)
- `POST /login` - Unified login for admins and hotel admins (requires role parameter)

#### Admin Routes (`/api/admin`)
- `POST /login` - Admin login (legacy endpoint)

#### User Routes (`/api/users`)
- `POST /register` - User registration
- `POST /login` - User login
- `GET /orders` - Get user orders (authenticated)

#### Hotel Routes (`/api/hotels`)
- `POST /register` - Hotel registration
- `POST /login` - Hotel login
- `POST /food` - Add food item (authenticated)
- `GET /orders` - Get hotel orders (authenticated)
- `PATCH /orders/:id` - Update order status (authenticated)

#### Food Routes (`/api/food`)
- `GET /` - Get all food items

#### Order Routes (`/api/orders`)
- `POST /place` - Place new order (authenticated)
- `GET /admin/orders` - Get all orders (admin only)
- `PATCH /admin/orders/:id` - Update order status (admin only)
- `DELETE /admin/orders/:id` - Delete order (admin only)

## Authentication

The API uses JWT (JSON Web Tokens) for authentication:

- **Bearer Token**: Include `Authorization: Bearer <token>` header
- **Token Expiry**: 7 days
- **Roles**: `admin`, `user`, `hotel`

## Admin Credentials

After running the setup scripts, you can login with any of these admin accounts:

### **Primary Admin** (from existing data)
- **Name**: `mainadmin`
- **Email**: `adminreplate@gmail.com`
- **Password**: `admin123`

### **System Admin** (from seed script)
- **Name**: `System Administrator`
- **Email**: `admin@replate.com`
- **Password**: `admin123`

All passwords are securely hashed using bcrypt.

## Project Structure

```
replate-backend/
├── db.js                 # Database connection
├── server.js            # Main server file
├── seed-admin.js        # Admin user seeding script
├── middleware/
│   └── authMiddleware.js # JWT authentication middleware
├── routes/
│   ├── adminRoutes.js   # Admin endpoints
│   ├── userRoutes.js    # User endpoints
│   ├── hotelRoutes.js   # Hotel endpoints
│   ├── foodRoutes.js    # Food endpoints
│   └── orderRoutes.js   # Order endpoints
├── frontend/            # Frontend files
├── .env                 # Environment variables
└── package.json         # Dependencies and scripts
```

## Security Notes

⚠️ **Important**: This is a development setup. In production:

- Use hashed passwords (bcrypt)
- Use environment-specific JWT secrets
- Implement rate limiting
- Add input validation and sanitization
- Use HTTPS
- Implement proper CORS policies

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

ISC License