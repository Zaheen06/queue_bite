// Socket event constants - shared between client and server
const SOCKET_EVENTS = {
    // Order lifecycle events
    ORDER_PLACED: 'ORDER_PLACED',
    QUEUE_ASSIGNED: 'QUEUE_ASSIGNED',
    QUEUE_POSITION_UPDATED: 'QUEUE_POSITION_UPDATED',
    COOKING_STARTED: 'COOKING_STARTED',
    COOKING_PROGRESS: 'COOKING_PROGRESS',
    PACKING: 'PACKING',
    READY_FOR_PICKUP: 'READY_FOR_PICKUP',
    RIDER_ASSIGNED: 'RIDER_ASSIGNED',
    OUT_FOR_DELIVERY: 'OUT_FOR_DELIVERY',
    RIDER_LOCATION_UPDATE: 'RIDER_LOCATION_UPDATE',
    DELIVERED: 'DELIVERED',

    // Delay & compensation
    ETA_UPDATED: 'ETA_UPDATED',
    ORDER_DELAYED: 'ORDER_DELAYED',
    COMPENSATION_CREDITED: 'COMPENSATION_CREDITED',

    // Kitchen events
    KITCHEN_PAUSED: 'KITCHEN_PAUSED',
    KITCHEN_RESUMED: 'KITCHEN_RESUMED',
    KITCHEN_OVERLOADED: 'KITCHEN_OVERLOADED',

    // Order updates
    ORDER_CANCELLED: 'ORDER_CANCELLED',
    ORDER_MODIFIED: 'ORDER_MODIFIED',

    // Room management
    JOIN_ORDER_ROOM: 'JOIN_ORDER_ROOM',
    LEAVE_ORDER_ROOM: 'LEAVE_ORDER_ROOM',
    JOIN_KITCHEN_ROOM: 'JOIN_KITCHEN_ROOM',
};

// Socket handler for real-time events
const socketHandlers = (io, socket) => {
    console.log(`👤 Client connected: ${socket.id}`);

    // Join order room for real-time updates on specific order
    socket.on(SOCKET_EVENTS.JOIN_ORDER_ROOM, ({ orderId }) => {
        socket.join(`order:${orderId}`);
        console.log(`📦 Client ${socket.id} joined order room: ${orderId}`);
    });

    // Leave order room
    socket.on(SOCKET_EVENTS.LEAVE_ORDER_ROOM, ({ orderId }) => {
        socket.leave(`order:${orderId}`);
        console.log(`📦 Client ${socket.id} left order room: ${orderId}`);
    });

    // Join kitchen room for queue updates
    socket.on(SOCKET_EVENTS.JOIN_KITCHEN_ROOM, ({ kitchenId }) => {
        socket.join(`kitchen:${kitchenId}`);
        console.log(`🍳 Client ${socket.id} joined kitchen room: ${kitchenId}`);
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
        console.log(`👤 Client disconnected: ${socket.id}, reason: ${reason}`);
    });
};

// Emit helpers for server-side use
const emitToOrder = (io, orderId, event, data) => {
    io.to(`order:${orderId}`).emit(event, { orderId, ...data, timestamp: new Date() });
};

const emitToKitchen = (io, kitchenId, event, data) => {
    io.to(`kitchen:${kitchenId}`).emit(event, { kitchenId, ...data, timestamp: new Date() });
};

const emitToAll = (io, event, data) => {
    io.emit(event, { ...data, timestamp: new Date() });
};

module.exports = {
    SOCKET_EVENTS,
    socketHandlers,
    emitToOrder,
    emitToKitchen,
    emitToAll
};
