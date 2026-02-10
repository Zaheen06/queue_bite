const cron = require('node-cron');
const { SOCKET_EVENTS, emitToOrder } = require('../socket/handlers');

/**
 * Delay Detection & Auto-Compensation Engine
 * 
 * Runs every minute to:
 * - Check for delayed orders
 * - Auto-compensate based on delay tiers
 * - Update order status
 * - Emit real-time notifications
 */
class DelayEngine {
    constructor(io, supabase) {
        this.io = io;
        this.supabase = supabase;
        this.isRunning = false;
        this.graceMinutes = parseInt(process.env.DELAY_GRACE_MINUTES) || 5;

        // Compensation tiers (in minutes and amount in rupees)
        this.compensationTiers = [
            { minDelay: 30, amount: 200 },
            { minDelay: 20, amount: 100 },
            { minDelay: 10, amount: 50 },
        ];
    }

    /**
     * Start the delay monitoring cron job
     * Runs every minute
     */
    start() {
        if (this.isRunning) return;

        console.log('⏱️  Delay Engine started - monitoring every minute');

        // Run every minute
        cron.schedule('* * * * *', async () => {
            try {
                await this.checkForDelays();
            } catch (error) {
                console.error('Delay Engine error:', error);
            }
        });

        this.isRunning = true;
    }

    /**
     * Check all active orders for delays
     */
    async checkForDelays() {
        const now = new Date();
        const graceTime = new Date(now.getTime() - this.graceMinutes * 60 * 1000).toISOString();

        // Find orders that should have been delivered but aren't
        // Mongoose: status: { $in: ['queued', 'cooking', 'ready', 'out_for_delivery'] }
        //          promisedETA: { $lt: graceTime },
        //          isDelayed: false

        const { data: potentiallyDelayed, error } = await this.supabase
            .from('orders')
            .select(`
                *,
                kitchen:kitchens(name, avg_prep_time)
            `)
            .in('status', ['queued', 'cooking', 'ready', 'out_for_delivery'])
            .lt('promised_eta', graceTime)
            .eq('is_delayed', false);

        if (error) {
            console.error('Error checking for delays:', error.message);
            return;
        }

        for (const order of potentiallyDelayed || []) {
            await this.processDelayedOrder(order);

            // Attempt compensation immediately after marking delayed
            // (safe: creditCompensation checks tiers + is_compensated)
            try {
                await this.creditCompensation({
                    ...order,
                    is_delayed: true,
                    delay_minutes: Math.floor((now.getTime() - new Date(order.promised_eta).getTime()) / 60000),
                });
            } catch (e) {
                console.error(`Error crediting compensation for delayed order ${order.id}:`, e?.message || e);
            }
        }

        // Also check already delayed orders that haven't been compensated
        const { data: uncompensatedDelayed, error: uncompError } = await this.supabase
            .from('orders')
            .select('*')
            .eq('is_delayed', true)
            .eq('is_compensated', false)
            .neq('status', 'delivered')
            .neq('status', 'cancelled');

        if (uncompError) {
            console.error('Error checking uncompensated orders:', uncompError.message);
            return;
        }

        for (const order of uncompensatedDelayed || []) {
            await this.updateDelayMinutes(order);

            // If delay crossed a tier threshold, credit now (order is still active)
            try {
                // refresh delay_minutes locally to avoid waiting for next cycle
                const delayMinutes = Math.floor((Date.now() - new Date(order.promised_eta).getTime()) / 60000);
                await this.creditCompensation({ ...order, delay_minutes: delayMinutes });
            } catch (e) {
                console.error(`Error crediting compensation for order ${order.id}:`, e?.message || e);
            }
        }
    }

    /**
     * Process a newly detected delayed order
     */
    async processDelayedOrder(order) {
        const now = new Date();
        const delayMs = now.getTime() - new Date(order.promised_eta).getTime();
        const delayMinutes = Math.floor(delayMs / 60000);

        // Update order in DB
        const { error } = await this.supabase
            .from('orders')
            .update({
                is_delayed: true,
                delay_minutes: delayMinutes,
                // delayDetectedAt: now // stored in system logs or implicit? Let's assume schema has it or we ignore
            })
            .eq('id', order.id);

        if (error) {
            console.error('Error updating delayed order:', error.message);
            return;
        }

        console.log(`⚠️  Order ${order.id} delayed by ${delayMinutes} minutes`);

        // Emit delay notification
        emitToOrder(this.io, order.id, SOCKET_EVENTS.ORDER_DELAYED, {
            delayMinutes,
            originalETA: order.promised_eta,
            reason: 'Order is taking longer than expected'
        });

        // Calculate new estimated time
        const newETA = new Date(now.getTime() + 15 * 60 * 1000).toISOString(); // Add 15 min buffer

        emitToOrder(this.io, order.id, SOCKET_EVENTS.ETA_UPDATED, {
            newETA,
            reason: 'Delay detected - revised estimate'
        });
    }

    /**
     * Update delay minutes for already delayed order
     */
    async updateDelayMinutes(order) {
        const now = new Date();
        const delayMs = now.getTime() - new Date(order.promised_eta).getTime();
        const delayMinutes = Math.floor(delayMs / 60000);

        if (delayMinutes > order.delay_minutes) {
            await this.supabase
                .from('orders')
                .update({ delay_minutes: delayMinutes })
                .eq('id', order.id);
        }
    }

    /**
     * Calculate compensation amount based on delay
     */
    calculateCompensation(delayMinutes) {
        for (const tier of this.compensationTiers) {
            if (delayMinutes >= tier.minDelay) {
                return tier.amount;
            }
        }
        return 0;
    }

    /**
     * Credit compensation to user wallet
     */
    async creditCompensation(order) {
        if (order.is_compensated) return null;

        const compensation = this.calculateCompensation(order.delay_minutes);
        if (compensation === 0) return null;

        // Find or create wallet
        // In Supabase, wallet should exist for user. 
        let { data: wallet, error: walletError } = await this.supabase
            .from('wallets')
            .select('*')
            .eq('user_id', order.user_id)
            .single();

        if (!wallet) {
            // Need to create one? usually creates on signup.
            console.error(`No wallet found for user ${order.user_id}`);
            return null;
        }

        // Credit wallet
        const newBalance = wallet.balance + compensation;

        const { error: updateError } = await this.supabase
            .from('wallets')
            .update({ balance: newBalance })
            .eq('id', wallet.id);

        if (updateError) {
            console.error('Error updating wallet:', updateError.message);
            return null;
        }

        // Create transaction record
        const { data: transaction, error: txError } = await this.supabase
            .from('transactions')
            .insert({
                wallet_id: wallet.id,
                order_id: order.id,
                type: 'credit',
                amount: compensation,
                reason: `Delay compensation (${order.delay_minutes} mins late)`,
                balance_after: newBalance
            })
            .select()
            .single();

        if (txError) {
            console.error('Error creating transaction:', txError.message);
        }

        // Update order
        await this.supabase
            .from('orders')
            .update({
                compensation_amount: compensation,
                is_compensated: true,
                compensated_at: new Date().toISOString()
            })
            .eq('id', order.id);

        console.log(`💰 Credited ₹${compensation} to user ${order.user_id} for order ${order.id}`);

        // Emit compensation notification
        emitToOrder(this.io, order.id, SOCKET_EVENTS.COMPENSATION_CREDITED, {
            amount: compensation,
            delayMinutes: order.delay_minutes,
            newBalance: newBalance,
            transactionId: transaction?.id
        });

        return { compensation, transaction, newBalance };
    }
}

module.exports = DelayEngine;
