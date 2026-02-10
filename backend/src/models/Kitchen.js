const mongoose = require('mongoose');

const kitchenSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Kitchen name is required'],
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    cuisine: [{
        type: String,
        trim: true
    }],
    location: {
        street: String,
        city: String,
        state: String,
        zipCode: String,
        coordinates: {
            lat: Number,
            lng: Number
        }
    },
    contactPhone: {
        type: String,
        required: true
    },
    avgPrepTime: {
        type: Number,
        default: 15, // minutes per order
        required: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    isPaused: {
        type: Boolean,
        default: false
    },
    currentQueue: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order'
    }],
    stats: {
        totalOrders: {
            type: Number,
            default: 0
        },
        avgDelay: {
            type: Number,
            default: 0
        },
        onTimeDeliveryRate: {
            type: Number,
            default: 100
        }
    },
    menuItems: [{
        name: String,
        description: String,
        price: Number,
        category: String,
        isAvailable: {
            type: Boolean,
            default: true
        },
        image: String
    }]
}, {
    timestamps: true
});

module.exports = mongoose.model('Kitchen', kitchenSchema);
