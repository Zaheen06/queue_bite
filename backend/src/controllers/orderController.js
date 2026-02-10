const Order = require('../models/Order');
const Kitchen = require('../models/Kitchen');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const QueueService = require('../services/queueService');
const DelayEngine = require('../services/delayEngine');
const { SOCKET_EVENTS, emitToOrder, emitToKitchen } = require('../socket/handlers');

// Order status flow
const STATUS_FLOW = {
    pending: ['queued', 'cancelled'],
    queued: ['cooking', 'cancelled'],
    cooking: ['packing', 'cancelled'],
    packing: ['ready', 'cancelled'],
    ready: ['out_for_delivery', 'cancelled'],
    out_for_delivery: ['delivered'],
    delivered: [],
    cancelled: []
};

const STATUS_EVENTS = {
    queued: SOCKET_EVENTS.QUEUE_ASSIGNED,
    cooking: SOCKET_EVENTS.COOKING_STARTED,
    packing: SOCKET_EVENTS.PACKING,
    ready: SOCKET_EVENTS.READY_FOR_PICKUP,
    out_for_delivery: SOCKET_EVENTS.OUT_FOR_DELIVERY,
    delivered: SOCKET_EVENTS.DELIVERED,
    cancelled: SOCKET_EVENTS.ORDER_CANCELLED
};

// @desc    Place new order
// @route   POST /api/orders
// @access  Private
const placeOrder = async (req, res) => {
    try {
        const { kitchenId, items, deliveryAddress, notes } = req.body;
        const io = req.app.get('io');
        const queueService = new QueueService(io);

        // Validate kitchen
        const kitchen = await Kitchen.findById(kitchenId);
        if (!kitchen) {
            return res.status(404).json({ success: false, message: 'Kitchen not found' });
        }
        if (!kitchen.isActive) {
            return res.status(400).json({ success: false, message: 'Kitchen is currently closed' });
        }
        if (kitchen.isPaused) {
            return res.status(400).json({ success: false, message: 'Kitchen is temporarily paused' });
        }

        // Check kitchen overload
        const isOverloaded = await queueService.checkKitchenOverload(kitchenId);
        if (isOverloaded) {
            return res.status(400).json({
                success: false,
                message: 'Kitchen is currently overloaded. Please try again later.'
            });
        }

        // Calculate total
        const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

        // Create order
        const order = await Order.create({
            user: req.user._id,
            kitchen: kitchenId,
            items,
            totalAmount,
            status: 'pending',
            deliveryAddress: deliveryAddress || req.user.address,
            notes,
            timeline: [{
                status: 'pending',
                timestamp: new Date(),
                message: 'Order placed'
            }],
            timestamps: { placed: new Date() }
        });

        // Add to queue (handles position, ETA, and real-time updates)
        const queueInfo = await queueService.addToQueue(order, kitchen);

        // Add timeline entry
        order.timeline.push({
            status: 'queued',
            timestamp: new Date(),
            message: `Added to queue at position ${queueInfo.queuePosition}`
        });
        await order.save();

        // Populate for response
        await order.populate('kitchen', 'name cuisine avgPrepTime');

        res.status(201).json({
            success: true,
            data: {
                ...order.toObject(),
                ...queueInfo
            }
        });
    } catch (error) {
        console.error('Place order error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get user's orders
// @route   GET /api/orders
// @access  Private
const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user._id })
            .populate('kitchen', 'name cuisine')
            .sort({ createdAt: -1 });

        res.json({ success: true, count: orders.length, data: orders });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get single order with live data
// @route   GET /api/orders/:id
// @access  Private
const getOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('kitchen', 'name cuisine avgPrepTime isPaused');

        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        // Recalculate live queue position
        if (['queued', 'cooking'].includes(order.status)) {
            const ordersAhead = await Order.countDocuments({
                kitchen: order.kitchen._id,
                status: { $in: ['queued', 'cooking'] },
                createdAt: { $lt: order.createdAt }
            });
            order.queuePosition = ordersAhead + 1;

            // Calculate live ETA
            const avgPrepTime = order.kitchen.avgPrepTime;
            const etaMinutes = order.queuePosition * avgPrepTime;
            order._doc.liveEtaMinutes = etaMinutes;
        }

        res.json({ success: true, data: order });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private
const updateOrderStatus = async (req, res) => {
    try {
        const { status, message } = req.body;
        const io = req.app.get('io');
        const queueService = new QueueService(io);
        const delayEngine = new DelayEngine(io);

        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        // Validate status transition
        const allowedStatuses = STATUS_FLOW[order.status];
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Cannot transition from ${order.status} to ${status}`
            });
        }

        const previousStatus = order.status;
        order.status = status;

        // Add timestamp
        const timestampKey = status.replace('_', '');
        order.timestamps[status] = new Date();

        // Add timeline entry
        order.timeline.push({
            status,
            timestamp: new Date(),
            message: message || `Order ${status.replace('_', ' ')}`
        });

        // Handle specific status actions
        switch (status) {
            case 'cooking':
                // Freeze the promised ETA when cooking starts
                order.frozenETA = order.promisedETA;
                emitToOrder(io, order._id, SOCKET_EVENTS.COOKING_STARTED, {
                    startedAt: new Date(),
                    estimatedMinutes: order.kitchen?.avgPrepTime || 15
                });
                break;

            case 'ready':
                emitToOrder(io, order._id, SOCKET_EVENTS.READY_FOR_PICKUP, {});
                break;

            case 'out_for_delivery':
                emitToOrder(io, order._id, SOCKET_EVENTS.OUT_FOR_DELIVERY, {});
                break;

            case 'delivered':
                // Process delivery and potential compensation
                await delayEngine.processOrderDelivered(order);
                await queueService.removeFromQueue(order._id, order.kitchen, 'completed');
                emitToOrder(io, order._id, SOCKET_EVENTS.DELIVERED, {
                    deliveredAt: new Date(),
                    wasDelayed: order.isDelayed,
                    compensation: order.compensationAmount
                });
                break;

            case 'cancelled':
                // Remove from queue and shift others
                await queueService.removeFromQueue(order._id, order.kitchen, 'cancelled');
                break;
        }

        await order.save();
        await order.populate('kitchen', 'name');

        res.json({ success: true, data: order });
    } catch (error) {
        console.error('Update status error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Cancel order
// @route   PUT /api/orders/:id/cancel
// @access  Private
const cancelOrder = async (req, res) => {
    try {
        const { reason } = req.body;
        const io = req.app.get('io');
        const queueService = new QueueService(io);

        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        // Can only cancel if not yet out for delivery
        if (['out_for_delivery', 'delivered', 'cancelled'].includes(order.status)) {
            return res.status(400).json({
                success: false,
                message: 'Cannot cancel order in this status'
            });
        }

        order.status = 'cancelled';
        order.cancelReason = reason;
        order.timestamps.cancelled = new Date();
        order.timeline.push({
            status: 'cancelled',
            timestamp: new Date(),
            message: reason || 'Order cancelled by user'
        });

        await order.save();

        // Remove from queue and update positions
        await queueService.removeFromQueue(order._id, order.kitchen, 'cancelled');

        res.json({ success: true, data: order });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all orders (admin)
// @route   GET /api/orders/all
// @access  Private/Admin
const getAllOrders = async (req, res) => {
    try {
        const { status, kitchen, limit = 100 } = req.query;

        const filter = {};
        if (status) filter.status = status;
        if (kitchen) filter.kitchen = kitchen;

        const orders = await Order.find(filter)
            .populate('user', 'name email')
            .populate('kitchen', 'name')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit));

        res.json({ success: true, count: orders.length, data: orders });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get order timeline
// @route   GET /api/orders/:id/timeline
// @access  Private
const getOrderTimeline = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .select('timeline status queuePosition promisedETA isDelayed');

        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        res.json({ success: true, data: order.timeline });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
    placeOrder,
    getMyOrders,
    getOrder,
    updateOrderStatus,
    cancelOrder,
    getAllOrders,
    getOrderTimeline
};
