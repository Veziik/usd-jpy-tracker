const request = require('supertest');
const USDJPYApiServer = require('../../backend/server');
const axios = require('axios');

jest.mock('axios');

describe('API Integration Tests', () => {
    let server;
    let app;

    beforeEach(async () => {
        server = new USDJPYApiServer(8003);
        await server.start();
        app = server.app;
    });

    afterEach(async () => {
        await server.stop();
        jest.clearAllMocks();
    });

    describe('GET /health', () => {
        it('should return healthy status', async () => {
            const response = await request(app)
                .get('/health')
                .expect(200);

            expect(response.body).toHaveProperty('status', 'healthy');
            expect(response.body).toHaveProperty('timestamp');
        });

        it('should return valid ISO timestamp', async () => {
            const response = await request(app)
                .get('/health')
                .expect(200);

            const timestamp = new Date(response.body.timestamp);
            expect(timestamp.toISOString()).toBe(response.body.timestamp);
        });
    });

    describe('GET /api/rates/usd-jpy', () => {
        it('should return successful rate response', async () => {
            axios.get.mockResolvedValue({
                data: { conversion_rate: 150.25 }
            });

            const response = await request(app)
                .get('/api/rates/usd-jpy')
                .expect(200);

            expect(response.body).toEqual({
                success: true,
                rate: 150.25,
                timestamp: expect.any(String),
                source: 'exchangerate-api.com'
            });
        });

        it('should return 500 when external API fails', async () => {
            axios.get.mockRejectedValue(new Error('API Error'));

            const response = await request(app)
                .get('/api/rates/usd-jpy')
                .expect(500);

            expect(response.body).toEqual({
                success: false,
                error: 'Failed to fetch exchange rate',
                timestamp: expect.any(String)
            });
        });

        it('should have correct CORS headers', async () => {
            axios.get.mockResolvedValue({
                data: { conversion_rate: 150.25 }
            });

            const response = await request(app)
                .get('/api/rates/usd-jpy')
                .expect(200);

            expect(response.headers['access-control-allow-origin']).toBe('*');
        });

        it('should return JSON content type', async () => {
            axios.get.mockResolvedValue({
                data: { conversion_rate: 150.25 }
            });

            const response = await request(app)
                .get('/api/rates/usd-jpy')
                .expect(200);

            expect(response.headers['content-type']).toMatch(/application\/json/);
        });
    });

    describe('Rate Limiting', () => {
        it('should allow requests within limit', async () => {
            axios.get.mockResolvedValue({
                data: { conversion_rate: 150.25 }
            });

            // Make 5 requests (well within 100 limit)
            for (let i = 0; i < 5; i++) {
                await request(app)
                    .get('/api/rates/usd-jpy')
                    .expect(200);
            }
        });

        it('should return 429 when rate limit exceeded', async () => {
            axios.get.mockResolvedValue({
                data: { conversion_rate: 150.25 }
            });

            // Make 101 requests to exceed limit
            const requests = [];
            for (let i = 0; i < 101; i++) {
                requests.push(
                    request(app).get('/api/rates/usd-jpy')
                );
            }

            const responses = await Promise.all(requests);
            
            // At least one should be rate limited
            const rateLimited = responses.find(r => r.status === 429);
            expect(rateLimited).toBeDefined();
            expect(rateLimited.body).toEqual({
                error: 'Too many requests, try again later'
            });
        });

        it('should not apply rate limiting to health endpoint', async () => {
            // Make many requests to health endpoint
            for (let i = 0; i < 150; i++) {
                await request(app)
                    .get('/health')
                    .expect(200);
            }
        });
    });

    describe('Error Handling', () => {
        it('should handle invalid external API response', async () => {
            axios.get.mockResolvedValue({
                data: { invalid: 'response' }
            });

            const response = await request(app)
                .get('/api/rates/usd-jpy')
                .expect(500);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toBe('Failed to fetch exchange rate');
        });

        it('should handle network errors gracefully', async () => {
            const error = new Error('Network error');
            error.code = 'ENOTFOUND';
            axios.get.mockRejectedValue(error);

            const response = await request(app)
                .get('/api/rates/usd-jpy')
                .expect(500);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toBe('Failed to fetch exchange rate');
        });

        it('should handle timeout errors', async () => {
            const error = new Error('Timeout');
            error.code = 'TIMEOUT';
            axios.get.mockRejectedValue(error);

            const response = await request(app)
                .get('/api/rates/usd-jpy')
                .expect(500);

            expect(response.body.success).toBe(false);
        });
    });

    describe('Unknown Routes', () => {
        it('should return 404 for unknown routes', async () => {
            await request(app)
                .get('/unknown')
                .expect(404);
        });

        it('should return 404 for invalid API routes', async () => {
            await request(app)
                .get('/api/invalid')
                .expect(404);
        });
    });
});