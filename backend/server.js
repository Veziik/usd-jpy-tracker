const express = require('express');
const cors = require('cors');
const axios = require('axios');
const rateLimit = require('express-rate-limit');

class USDJPYApiServer {
    constructor(port = 8001) {
        this.app = express();
        this.port = port;
        this.apiKey = process.env.EXCHANGE_API_KEY || 'demo-key';
        this.baseUrl = 'https://v6.exchangerate-api.com/v6';
        this.setupMiddleware();
        this.setupRoutes();
    }

    setupMiddleware() {
        // Rate limiting: 100 requests per 15 minutes
        const limiter = rateLimit({
            windowMs: 15 * 60 * 1000,
            max: 100,
            message: { error: 'Too many requests, try again later' }
        });

        this.app.use(cors());
        this.app.use(express.json());
        this.app.use('/api/', limiter);
    }

    setupRoutes() {
        // Health check endpoint
        this.app.get('/health', (req, res) => {
            res.json({ status: 'healthy', timestamp: new Date().toISOString() });
        });

        // USD to JPY exchange rate endpoint
        this.app.get('/api/rates/usd-jpy', async (req, res) => {
            try {
                const rate = await this.fetchUSDJPYRate();
                res.json({
                    success: true,
                    rate: rate,
                    timestamp: new Date().toISOString(),
                    source: 'exchangerate-api.com'
                });
            } catch (error) {
                console.error('Rate fetch error:', error.message);
                res.status(500).json({
                    success: false,
                    error: 'Failed to fetch exchange rate',
                    timestamp: new Date().toISOString()
                });
            }
        });
    }

    async fetchUSDJPYRate() {
        const url = `${this.baseUrl}/${this.apiKey}/pair/USD/JPY`;
        
        try {
            const response = await axios.get(url, { timeout: 5000 });
            
            if (response.data && response.data.conversion_rate) {
                return parseFloat(response.data.conversion_rate);
            }
            
            throw new Error('Invalid API response format');
        } catch (error) {
            if (error.code === 'ENOTFOUND' || error.code === 'TIMEOUT') {
                throw new Error('External API unavailable');
            }
            throw error;
        }
    }

    start() {
        return new Promise((resolve) => {
            this.server = this.app.listen(this.port, () => {
                console.log(`USD/JPY API server running on port ${this.port}`);
                resolve(this.server);
            });
        });
    }

    stop() {
        return new Promise((resolve) => {
            if (this.server) {
                this.server.close(resolve);
            } else {
                resolve();
            }
        });
    }
}

module.exports = USDJPYApiServer;

// Start server if called directly
if (require.main === module) {
    const server = new USDJPYApiServer();
    server.start();
}