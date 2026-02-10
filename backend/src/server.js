require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
// const connectDB = require('./config/database'); // MongoDB removed
const { socketHandlers } = require('./socket/handlers');
const DelayEngine = require('./services/delayEngine');
const supabase = require('./config/supabase');

// Import routes (Commented out as they use Mongoose - migrate if needed)
// const authRoutes = require('./routes/auth');
// const orderRoutes = require('./routes/orders');
// const kitchenRoutes = require('./routes/kitchens');
// const walletRoutes = require('./routes/wallet');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3000',
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        credentials: true
    },
    transports: ['websocket', 'polling'],
    pingTimeout: 60000,
    pingInterval: 25000
});

// Connect to MongoDB - REMOVED
// connectDB();

// Middleware
app.use(helmet());
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Queue-Bite API is running (Supabase Mode)',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// API Routes - Commented out for now
// app.use('/api/auth', authRoutes);
// app.use('/api/orders', orderRoutes);
// app.use('/api/kitchens', kitchenRoutes);
// app.use('/api/wallet', walletRoutes);

// Socket.io connection handling
io.on('connection', (socket) => {
    socketHandlers(io, socket);
});

// Make io accessible throughout the app
app.set('io', io);

// Initialize and start delay detection engine
const delayEngine = new DelayEngine(io, supabase);
delayEngine.start();
app.set('delayEngine', delayEngine);

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err.stack);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal Server Error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

const PORT = process.env.PORT || 5001; // Changed to 5001 to avoid conflict if old process stuck

server.listen(PORT, () => {
    console.log('');
    console.log('🍔 ==========================================');
    console.log('   QUEUE-BITE SERVER STARTED');
    console.log('==========================================');
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📡 Socket.io ready for connections`);
    console.log(`⏱️  Delay Engine monitoring active`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log('==========================================');
    console.log('');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
    console.error('Unhandled Rejection:', err);
});
