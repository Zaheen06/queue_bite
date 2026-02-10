const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');

// @desc    Get wallet balance
// @route   GET /api/wallet
// @access  Private
const getWallet = async (req, res) => {
    try {
        let wallet = await Wallet.findOne({ user: req.user._id });

        if (!wallet) {
            wallet = await Wallet.create({ user: req.user._id, balance: 0 });
        }

        res.json({
            success: true,
            data: wallet
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get transaction history
// @route   GET /api/wallet/transactions
// @access  Private
const getTransactions = async (req, res) => {
    try {
        const wallet = await Wallet.findOne({ user: req.user._id });

        if (!wallet) {
            return res.json({
                success: true,
                data: []
            });
        }

        const transactions = await Transaction.find({ wallet: wallet._id })
            .populate('order', 'totalAmount')
            .sort({ createdAt: -1 })
            .limit(50);

        res.json({
            success: true,
            count: transactions.length,
            data: transactions
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    getWallet,
    getTransactions
};
