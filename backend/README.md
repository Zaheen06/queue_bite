# Queue-Bite Backend

Backend API for Queue-Bite food delivery app with real-time queue tracking and automatic delay compensation.

## Setup

1. **Install dependencies:**
```bash
npm install
```

2. **Create `.env` file:**
```bash
cp .env.example .env
```

3. **Update `.env` with your values:**
- Set MongoDB URI (local or Atlas)
- Set a strong JWT_SECRET
- Configure other environment variables

4. **Start development server:**
```bash
npm run dev
```

The server will run on http://localhost:5000

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)

### Orders (Coming soon)
- `POST /api/orders` - Place new order
- `GET /api/orders` - Get user orders
- `GET /api/orders/:id` - Get order details

### Kitchens (Coming soon)
- `GET /api/kitchens` - Get all kitchens
- `GET /api/kitchens/:id` - Get kitchen details

### Wallet (Coming soon)
- `GET /api/wallet` - Get wallet balance
- `GET /api/wallet/transactions` - Get transaction history

## Project Structure

```
backend/
├── src/
│   ├── config/
│   │   └── database.js
│   ├── controllers/
│   │   └── authController.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Kitchen.js
│   │   ├── Order.js
│   │   ├── Wallet.js
│   │   └── Transaction.js
│   ├── routes/
│   │   └── auth.js
│   ├── middleware/
│   │   └── auth.js
│   ├── services/
│   ├── utils/
│   ├── socket/
│   └── server.js
├── .env.example
├── .gitignore
└── package.json
```

## Environment Variables

See `.env.example` for all required environment variables.

## Technologies

- Node.js
- Express.js
- MongoDB + Mongoose
- Socket.io
- JWT Authentication
- bcrypt
