const Order = require('../models/Order');
const Kitchen = require('../models/Kitchen');
const { SOCKET_EVENTS, emitToOrder, emitToKitchen } = require('../socket/handlers');

/**
 * Queue Service - Handles all queue logic
 * - FIFO queue per kitchen
 * - Position calculation
 * - ETA calculation
 * - Queue shifting on cancel/complete
 */
class QueueService {
    constructor(io) {
        this.io = io;
    }

    /**
     * Calculate queue position for a new order
     */
    async calculateQueuePosition(kitchenId) {
        const activeOrders = await Order.countDocuments({
            kitchen: kitchenId,
            status: { $in: ['pending', 'queued', 'cooking'] }
        });
        return activeOrders + 1;
    }

    /**
     * Calculate ETA based on queue position and kitchen prep time
     * Formula: ETA = now + (ordersAhead × avgPrepTime)
     */
    async calculateETA(kitchenId, queuePosition) {
        const kitchen = await Kitchen.findById(kitchenId);
        if (!kitchen) throw new Error('Kitchen not found');

        const ordersAhead = queuePosition - 1;
        const currentOrderTime = kitchen.avgPrepTime;
        const totalMinutes = (ordersAhead * kitchen.avgPrepTime) + currentOrderTime;

        return {
            eta: new Date(Date.now() + totalMinutes * 60 * 1000),
            etaMinutes: totalMinutes,
            avgPrepTime: kitchen.avgPrepTime
        };
    }

    /**
     * Add order to kitchen queue
     */
    async addToQueue(order, kitchen) {
        const queuePosition = await this.calculateQueuePosition(kitchen._id);
        const { eta, etaMinutes } = await this.calculateETA(kitchen._id, queuePosition);

        // Update order with queue info
        order.queuePosition = queuePosition;
        order.promisedETA = eta;
        order.status = 'queued';
        order.timestamps.queued = new Date();
        await order.save();

        // Add to kitchen's current queue
        await Kitchen.findByIdAndUpdate(kitchen._id, {
            $push: { currentQueue: order._id },
            $inc: { 'stats.totalOrders': 1 }
        });

        // Emit real-time event
        emitToOrder(this.io, order._id, SOCKET_EVENTS.QUEUE_ASSIGNED, {
            queuePosition,
            eta,
            etaMinutes,
            kitchenName: kitchen.name
        });

        // Update all orders in this kitchen's queue
        await this.updateAllQueuePositions(kitchen._id);

        return { queuePosition, eta, etaMinutes };
    }

    /**
     * Remove order from queue (on cancel/complete)
     */
    async removeFromQueue(orderId, kitchenId, reason = 'completed') {
        // Remove from kitchen queue
        await Kitchen.findByIdAndUpdate(kitchenId, {
            $pull: { currentQueue: orderId }
        });

        // Shift all remaining orders up
        await this.updateAllQueuePositions(kitchenId);

        // Emit cancellation if needed
        if (reason === 'cancelled') {
            emitToOrder(this.io, orderId, SOCKET_EVENTS.ORDER_CANCELLED, { reason });
        }
    }

    /**
     * Update queue positions for all active orders in a kitchen
     * Called when order is added, cancelled, or completed
     */
    async updateAllQueuePositions(kitchenId) {
        const kitchen = await Kitchen.findById(kitchenId);
        if (!kitchen) return;

        // Get all active orders sorted by creation time (FIFO)
        const activeOrders = await Order.find({
            kitchen: kitchenId,
            status: { $in: ['queued', 'cooking'] }
        }).sort({ createdAt: 1 });

        // Update each order's queue position
        for (let i = 0; i < activeOrders.length; i++) {
            const order = activeOrders[i];
            const newPosition = i + 1;

            if (order.queuePosition !== newPosition) {
                const { eta, etaMinutes } = await this.calculateETA(kitchenId, newPosition);

                order.queuePosition = newPosition;
                // Only update ETA if order hasn't started cooking
                if (order.status === 'queued') {
                    order.promisedETA = eta;
                }
                await order.save();

                // Emit position update
                emitToOrder(this.io, order._id, SOCKET_EVENTS.QUEUE_POSITION_UPDATED, {
                    queuePosition: newPosition,
                    previousPosition: order.queuePosition,
                    eta,
                    etaMinutes
                });
            }
        }

        // Emit kitchen queue update
        emitToKitchen(this.io, kitchenId, 'KITCHEN_QUEUE_UPDATED', {
            queueLength: activeOrders.length
        });
    }

    /**
     * Handle kitchen pause - freeze all orders
     */
    async pauseKitchenQueue(kitchenId, reason = 'Kitchen paused') {
        const kitchen = await Kitchen.findByIdAndUpdate(
            kitchenId,
            { isPaused: true },
            { new: true }
        );

        // Get all active orders
        const activeOrders = await Order.find({
            kitchen: kitchenId,
            status: { $in: ['queued', 'cooking'] }
        });

        // Recalculate ETAs with pause buffer
        for (const order of activeOrders) {
            // Add 15 min buffer for pause
            const newETA = new Date(order.promisedETA.getTime() + 15 * 60 * 1000);
            order.promisedETA = newETA;
            await order.save();

            emitToOrder(this.io, order._id, SOCKET_EVENTS.ETA_UPDATED, {
                newETA,
                reason: 'Kitchen temporarily paused'
            });
        }

        emitToKitchen(this.io, kitchenId, SOCKET_EVENTS.KITCHEN_PAUSED, { reason });
        return kitchen;
    }

    /**
     * Resume kitchen - recalculate all ETAs
     */
    async resumeKitchenQueue(kitchenId) {
        const kitchen = await Kitchen.findByIdAndUpdate(
            kitchenId,
            { isPaused: false },
            { new: true }
        );

        // Recalculate all ETAs
        await this.updateAllQueuePositions(kitchenId);

        emitToKitchen(this.io, kitchenId, SOCKET_EVENTS.KITCHEN_RESUMED, {});
        return kitchen;
    }

    /**
     * Check if kitchen is overloaded (>10 orders in queue)
     */
    async checkKitchenOverload(kitchenId, threshold = 10) {
        const queueLength = await Order.countDocuments({
            kitchen: kitchenId,
            status: { $in: ['queued', 'cooking'] }
        });

        if (queueLength >= threshold) {
            emitToKitchen(this.io, kitchenId, SOCKET_EVENTS.KITCHEN_OVERLOADED, {
                queueLength,
                threshold
            });
            return true;
        }
        return false;
    }
}

module.exports = QueueService;
