const Kitchen = require('../models/Kitchen');
const Order = require('../models/Order');
const QueueService = require('../services/queueService');
const DelayEngine = require('../services/delayEngine');

// @desc    Get all active kitchens
// @route   GET /api/kitchens
// @access  Public
const getKitchens = async (req, res) => {
    try {
        const kitchens = await Kitchen.find({ isActive: true })
            .select('-currentQueue')
            .sort({ 'stats.onTimeDeliveryRate': -1 });

        // Add live queue length to each kitchen
        const kitchensWithQueue = await Promise.all(kitchens.map(async (kitchen) => {
            const queueLength = await Order.countDocuments({
                kitchen: kitchen._id,
                status: { $in: ['queued', 'cooking'] }
            });
            return {
                ...kitchen.toObject(),
                liveQueueLength: queueLength,
                estimatedWait: queueLength * kitchen.avgPrepTime
            };
        }));

        res.json({
            success: true,
            count: kitchensWithQueue.length,
            data: kitchensWithQueue
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get single kitchen with menu
// @route   GET /api/kitchens/:id
// @access  Public
const getKitchen = async (req, res) => {
    try {
        const kitchen = await Kitchen.findById(req.params.id);

        if (!kitchen) {
            return res.status(404).json({ success: false, message: 'Kitchen not found' });
        }

        // Get live queue info
        const queueLength = await Order.countDocuments({
            kitchen: kitchen._id,
            status: { $in: ['queued', 'cooking'] }
        });

        res.json({
            success: true,
            data: {
                ...kitchen.toObject(),
                liveQueueLength: queueLength,
                estimatedWait: queueLength * kitchen.avgPrepTime
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Create kitchen (admin)
// @route   POST /api/kitchens
// @access  Private/Admin
const createKitchen = async (req, res) => {
    try {
        const kitchen = await Kitchen.create(req.body);
        res.status(201).json({ success: true, data: kitchen });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Update kitchen (admin)
// @route   PUT /api/kitchens/:id
// @access  Private/Admin
const updateKitchen = async (req, res) => {
    try {
        const kitchen = await Kitchen.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!kitchen) {
            return res.status(404).json({ success: false, message: 'Kitchen not found' });
        }

        res.json({ success: true, data: kitchen });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Pause kitchen
// @route   PUT /api/kitchens/:id/pause
// @access  Private/Admin
const pauseKitchen = async (req, res) => {
    try {
        const { reason } = req.body;
        const io = req.app.get('io');
        const queueService = new QueueService(io);

        const kitchen = await queueService.pauseKitchenQueue(req.params.id, reason);

        res.json({
            success: true,
            data: kitchen,
            message: 'Kitchen paused. All active orders notified.'
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Resume kitchen
// @route   PUT /api/kitchens/:id/resume
// @access  Private/Admin
const resumeKitchen = async (req, res) => {
    try {
        const io = req.app.get('io');
        const queueService = new QueueService(io);

        const kitchen = await queueService.resumeKitchenQueue(req.params.id);

        res.json({
            success: true,
            data: kitchen,
            message: 'Kitchen resumed. All ETAs recalculated.'
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get kitchen statistics
// @route   GET /api/kitchens/:id/stats
// @access  Private/Admin
const getKitchenStats = async (req, res) => {
    try {
        const { days = 7 } = req.query;
        const io = req.app.get('io');
        const delayEngine = new DelayEngine(io);

        const stats = await delayEngine.getKitchenDelayStats(req.params.id, parseInt(days));
        const kitchen = await Kitchen.findById(req.params.id).select('name stats');

        res.json({
            success: true,
            data: {
                kitchen: kitchen?.name,
                period: `Last ${days} days`,
                ...stats
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Seed sample kitchens
// @route   POST /api/kitchens/seed
// @access  Public (development)
const seedKitchens = async (req, res) => {
    try {
        const sampleKitchens = [
            {
                name: "Burger Palace",
                description: "Gourmet burgers made with premium ingredients and secret sauces",
                cuisine: ["American", "Fast Food", "Burgers"],
                location: { street: "123 Food Street", city: "Mumbai", state: "Maharashtra", zipCode: "400001" },
                contactPhone: "+91 9876543210",
                avgPrepTime: 15,
                isActive: true,
                stats: { totalOrders: 1250, avgDelay: 3, onTimeDeliveryRate: 94 },
                menuItems: [
                    { name: "Classic Smash Burger", description: "Double patty with american cheese, pickles, onions", price: 249, category: "Burgers", isAvailable: true, image: "🍔" },
                    { name: "Bacon BBQ Burger", description: "Crispy bacon, BBQ sauce, caramelized onions", price: 299, category: "Burgers", isAvailable: true, image: "🥓" },
                    { name: "Mushroom Swiss", description: "Sautéed mushrooms, swiss cheese, truffle aioli", price: 279, category: "Burgers", isAvailable: true, image: "🍄" },
                    { name: "Veggie Delight", description: "Plant-based patty with fresh vegetables", price: 199, category: "Burgers", isAvailable: true, image: "🥬" },
                    { name: "Loaded Fries", description: "Cheese, bacon bits, jalapeños, sour cream", price: 149, category: "Sides", isAvailable: true, image: "🍟" },
                    { name: "Onion Rings", description: "Beer battered with chipotle mayo", price: 129, category: "Sides", isAvailable: true, image: "🧅" },
                    { name: "Chocolate Shake", description: "Thick shake with whipped cream", price: 149, category: "Drinks", isAvailable: true, image: "🥤" }
                ]
            },
            {
                name: "Pizza Hub",
                description: "Wood-fired authentic Italian pizzas with imported ingredients",
                cuisine: ["Italian", "Pizza", "Pasta"],
                location: { street: "456 Cheese Lane", city: "Mumbai", state: "Maharashtra", zipCode: "400002" },
                contactPhone: "+91 9876543211",
                avgPrepTime: 20,
                isActive: true,
                stats: { totalOrders: 980, avgDelay: 5, onTimeDeliveryRate: 91 },
                menuItems: [
                    { name: "Margherita", description: "San Marzano tomatoes, fresh mozzarella, basil", price: 299, category: "Pizza", isAvailable: true, image: "🍕" },
                    { name: "Pepperoni Feast", description: "Double pepperoni, mozzarella, oregano", price: 399, category: "Pizza", isAvailable: true, image: "🍕" },
                    { name: "BBQ Chicken", description: "Grilled chicken, BBQ sauce, red onions", price: 449, category: "Pizza", isAvailable: true, image: "🍗" },
                    { name: "Veggie Supreme", description: "Bell peppers, olives, mushrooms, onions", price: 349, category: "Pizza", isAvailable: true, image: "🥗" },
                    { name: "Garlic Bread", description: "Herb butter, parmesan, garlic", price: 129, category: "Sides", isAvailable: true, image: "🥖" },
                    { name: "Bruschetta", description: "Toasted bread with tomato, basil topping", price: 179, category: "Sides", isAvailable: true, image: "🍞" }
                ]
            },
            {
                name: "Biryani House",
                description: "Authentic Hyderabadi dum biryani cooked in traditional handi",
                cuisine: ["Indian", "Mughlai", "Biryani"],
                location: { street: "789 Spice Road", city: "Mumbai", state: "Maharashtra", zipCode: "400003" },
                contactPhone: "+91 9876543212",
                avgPrepTime: 25,
                isActive: true,
                stats: { totalOrders: 2100, avgDelay: 4, onTimeDeliveryRate: 92 },
                menuItems: [
                    { name: "Chicken Dum Biryani", description: "Slow-cooked with saffron, aromatic spices", price: 349, category: "Biryani", isAvailable: true, image: "🍛" },
                    { name: "Mutton Biryani", description: "Tender mutton pieces, aged basmati rice", price: 449, category: "Biryani", isAvailable: true, image: "🍖" },
                    { name: "Veg Biryani", description: "Mixed vegetables, paneer, fragrant rice", price: 249, category: "Biryani", isAvailable: true, image: "🥕" },
                    { name: "Hyderabadi Biryani", description: "Special house recipe, family size", price: 599, category: "Biryani", isAvailable: true, image: "👨‍🍳" },
                    { name: "Mirchi Ka Salan", description: "Spicy peanut-sesame gravy", price: 99, category: "Sides", isAvailable: true, image: "🌶️" },
                    { name: "Raita", description: "Cooling yogurt with cucumber, mint", price: 69, category: "Sides", isAvailable: true, image: "🥛" },
                    { name: "Gulab Jamun", description: "Warm, soaked in sugar syrup", price: 89, category: "Dessert", isAvailable: true, image: "🍩" }
                ]
            },
            {
                name: "Sushi Express",
                description: "Fresh Japanese sushi and rolls prepared by trained chefs",
                cuisine: ["Japanese", "Sushi", "Asian"],
                location: { street: "321 Zen Street", city: "Mumbai", state: "Maharashtra", zipCode: "400004" },
                contactPhone: "+91 9876543213",
                avgPrepTime: 18,
                isActive: true,
                stats: { totalOrders: 650, avgDelay: 2, onTimeDeliveryRate: 96 },
                menuItems: [
                    { name: "California Roll", description: "Crab, avocado, cucumber, tobiko", price: 399, category: "Rolls", isAvailable: true, image: "🍣" },
                    { name: "Salmon Nigiri (4pc)", description: "Fresh salmon on seasoned rice", price: 449, category: "Nigiri", isAvailable: true, image: "🍣" },
                    { name: "Dragon Roll", description: "Eel, cucumber, avocado on top", price: 549, category: "Rolls", isAvailable: true, image: "🐉" },
                    { name: "Vegetable Tempura", description: "Assorted veggies, light batter", price: 299, category: "Starters", isAvailable: true, image: "🥢" },
                    { name: "Miso Soup", description: "Traditional with tofu, wakame", price: 129, category: "Soup", isAvailable: true, image: "🍜" },
                    { name: "Edamame", description: "Steamed, sea salt", price: 149, category: "Starters", isAvailable: true, image: "🫛" }
                ]
            },
            {
                name: "Taco Fiesta",
                description: "Authentic Mexican street food with homemade salsas",
                cuisine: ["Mexican", "Tacos", "Latin"],
                location: { street: "555 Salsa Avenue", city: "Mumbai", state: "Maharashtra", zipCode: "400005" },
                contactPhone: "+91 9876543214",
                avgPrepTime: 12,
                isActive: true,
                stats: { totalOrders: 820, avgDelay: 2, onTimeDeliveryRate: 97 },
                menuItems: [
                    { name: "Chicken Tacos (3pc)", description: "Grilled chicken, pico, lime crema", price: 249, category: "Tacos", isAvailable: true, image: "🌮" },
                    { name: "Carnitas Tacos (3pc)", description: "Slow-cooked pork, onions, cilantro", price: 279, category: "Tacos", isAvailable: true, image: "🐷" },
                    { name: "Fish Tacos (3pc)", description: "Beer-battered fish, cabbage slaw", price: 299, category: "Tacos", isAvailable: true, image: "🐟" },
                    { name: "Loaded Nachos", description: "Cheese, beans, jalapeños, sour cream", price: 199, category: "Starters", isAvailable: true, image: "🧀" },
                    { name: "Burrito Bowl", description: "Rice, beans, meat, guacamole", price: 329, category: "Bowls", isAvailable: true, image: "🥗" },
                    { name: "Churros", description: "Cinnamon sugar, chocolate dip", price: 149, category: "Dessert", isAvailable: true, image: "🥖" }
                ]
            }
        ];

        await Kitchen.deleteMany({});
        const kitchens = await Kitchen.insertMany(sampleKitchens);

        res.status(201).json({
            success: true,
            message: `${kitchens.length} sample kitchens created`,
            data: kitchens
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
    getKitchens,
    getKitchen,
    createKitchen,
    updateKitchen,
    pauseKitchen,
    resumeKitchen,
    getKitchenStats,
    seedKitchens
};
