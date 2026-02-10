const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    kitchen: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Kitchen',
        required: true
    },
    items: [{
        menuItemId: String,
        name: String,
        price: Number,
        quantity: { type: Number, default: 1 },
        notes: String
    }],
    totalAmount: {
        type: Number,
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'queued', 'cooking', 'packing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'],
        default: 'pending'
    },

    // Queue management
    queuePosition: {
        type: Number,
        default: 0
    },

    // ETA tracking
    promisedETA: Date,
    frozenETA: Date, // Frozen when cooking starts for delay calculation
    actualDeliveryTime: Date,

    // Delay tracking
    isDelayed: {
        type: Boolean,
        default: false
    },
    delayMinutes: {
        type: Number,
        default: 0
    },
    delayDetectedAt: Date,
    delayReason: String,

    // Compensation
    compensationAmount: {
        type: Number,
        default: 0
    },
    isCompensated: {
        type: Boolean,
        default: false
    },
    compensatedAt: Date,

    // Delivery
    deliveryAddress: {
        street: String,
        city: String,
        state: String,
        zipCode: String,
        coordinates: {
            lat: Number,
            lng: Number
        }
    },

    // Rider tracking
    rider: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    riderLocation: {
        lat: Number,
        lng: Number,
        updatedAt: Date
    },

    // Timeline - full event history
    timeline: [{
        status: String,
        timestamp: Date,
        message: String,
        metadata: mongoose.Schema.Types.Mixed
    }],

    // Timestamps for each status
    timestamps: {
        placed: Date,
        queued: Date,
        cooking: Date,
        packing: Date,
        ready: Date,
        out_for_delivery: Date,
        delivered: Date,
        cancelled: Date
    },

    // Cancellation
    cancelReason: String,

    // Notes
    notes: String,

    // Payment
    paymentMethod: {
        type: String,
        enum: ['wallet', 'cod', 'online'],
        default: 'cod'
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'paid', 'failed', 'refunded'],
        default: 'pending'
    }
}, {
    timestamps: true
});

// Indexes for efficient queries
orderSchema.index({ kitchen: 1, status: 1, createdAt: 1 });
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, promisedETA: 1 }); // For delay detection
orderSchema.index({ isDelayed: 1, isCompensated: 1 }); // For compensation processing

module.exports = mongoose.model('Order', orderSchema);
