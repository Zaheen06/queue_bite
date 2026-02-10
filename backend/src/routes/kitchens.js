const express = require('express');
const router = express.Router();
const {
    getKitchens,
    getKitchen,
    createKitchen,
    updateKitchen,
    pauseKitchen,
    resumeKitchen,
    getKitchenStats,
    seedKitchens
} = require('../controllers/kitchenController');
const { protect, authorize } = require('../middleware/auth');

// Public routes
router.get('/', getKitchens);
router.get('/:id', getKitchen);
router.post('/seed', seedKitchens);

// Admin routes
router.post('/', protect, authorize('admin'), createKitchen);
router.put('/:id', protect, authorize('admin'), updateKitchen);
router.put('/:id/pause', protect, authorize('admin'), pauseKitchen);
router.put('/:id/resume', protect, authorize('admin'), resumeKitchen);
router.get('/:id/stats', protect, authorize('admin'), getKitchenStats);

module.exports = router;
