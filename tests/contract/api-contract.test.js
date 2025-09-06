const request = require('supertest');
const USDJPYApiServer = require('../../backend/server');
const axios = require('axios');

jest.mock('axios');

describe('API Contract Tests', () => {
    let server;
    let app;

    beforeEach(async () => {
        server = new USDJPYApiServer(8004);
        await server.start();
        app = server.app;
    });

    afterEach(async () => {
        await server.stop();
        jest.clearAllMocks();
    });

    describe('Response Schema Validation', () => {
        describe('GET /api/rates/usd-jpy Success Response', () => {
            it('should match expected success schema', async () => {
                axios.get.mockResolvedValue({
                    data: { conversion_rate: 150.25 }
                });

                const response = await request(app)
                    .get('/api/rates/usd-jpy')
                    .expect(200);

                // Validate schema structure
                expect(response.body).toHaveProperty('success', true);
                expect(response.body).toHaveProperty('rate');
                expect(response.body).toHaveProperty('timestamp');
                expect(response.body).toHaveProperty('source', 'exchangerate-api.com');
            });

            it('should have correct data types', async () => {
                axios.get.mockResolvedValue({
                    data: { conversion_rate: 150.25 }
                });

                const response = await request(app)
                    .get('/api/rates/usd-jpy')
                    .expect(200);

                expect(typeof response.body.success).toBe('boolean');
                expect(typeof response.body.rate).toBe('number');
                expect(typeof response.body.timestamp).toBe('string');
                expect(typeof response.body.source).toBe('string');
            });

            it('should have valid ISO timestamp format', async () => {
                axios.get.mockResolvedValue({
                    data: { conversion_rate: 150.25 }
                });

                const response = await request(app)
                    .get('/api/rates/usd-jpy')
                    .expect(200);

                const isoRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
                expect(response.body.timestamp).toMatch(isoRegex);
            });
        });

        describe('GET /api/rates/usd-jpy Error Response', () => {
            it('should match expected error schema', async () => {
                axios.get.mockRejectedValue(new Error('API Error'));

                const response = await request(app)
                    .get('/api/rates/usd-jpy')
                    .expect(500);

                // Validate error schema structure
                expect(response.body).toHaveProperty('success', false);
                expect(response.body).toHaveProperty('error');
                expect(response.body).toHaveProperty('timestamp');
                expect(response.body).not.toHaveProperty('rate');
                expect(response.body).not.toHaveProperty('source');
            });

            it('should have correct error data types', async () => {
                axios.get.mockRejectedValue(new Error('API Error'));

                const response = await request(app)
                    .get('/api/rates/usd-jpy')
                    .expect(500);

                expect(typeof response.body.success).toBe('boolean');
                expect(typeof response.body.error).toBe('string');
                expect(typeof response.body.timestamp).toBe('string');
            });
        });

        describe('GET /health Response', () => {
            it('should match expected health check schema', async () => {
                const response = await request(app)
                    .get('/health')
                    .expect(200);

                expect(response.body).toHaveProperty('status', 'healthy');
                expect(response.body).toHaveProperty('timestamp');
            });

            it('should have correct health check data types', async () => {
                const response = await request(app)
                    .get('/health')
                    .expect(200);

                expect(typeof response.body.status).toBe('string');
                expect(typeof response.body.timestamp).toBe('string');
            });
        });

        describe('Rate Limit Response', () => {
            it('should match expected rate limit schema', async () => {
                // Trigger rate limit by making many requests
                const requests = [];
                for (let i = 0; i < 101; i++) {
                    requests.push(request(app).get('/api/rates/usd-jpy'));
                }

                const responses = await Promise.all(requests);
                const rateLimited = responses.find(r => r.status === 429);

                if (rateLimited) {
                    expect(rateLimited.body).toHaveProperty('error');
                    expect(typeof rateLimited.body.error).toBe('string');
                    expect(rateLimited.body.error).toBe('Too many requests, try again later');
                }
            });
        });
    });

    describe('HTTP Status Codes', () => {
        it('should return 200 for successful rate fetch', async () => {
            axios.get.mockResolvedValue({
                data: { conversion_rate: 150.25 }
            });

            await request(app)
                .get('/api/rates/usd-jpy')
                .expect(200);
        });

        it('should return 500 for server errors', async () => {
            axios.get.mockRejectedValue(new Error('Server Error'));

            await request(app)
                .get('/api/rates/usd-jpy')
                .expect(500);
        });

        it('should return 200 for health check', async () => {
            await request(app)
                .get('/health')
                .expect(200);
        });

        it('should return 404 for unknown endpoints', async () => {
            await request(app)
                .get('/unknown')
                .expect(404);
        });

        it('should return 429 for rate limited requests', async () => {
            axios.get.mockResolvedValue({
                data: { conversion_rate: 150.25 }
            });

            const requests = [];
            for (let i = 0; i < 101; i++) {
                requests.push(request(app).get('/api/rates/usd-jpy'));
            }

            const responses = await Promise.all(requests);
            const hasRateLimited = responses.some(r => r.status === 429);
            expect(hasRateLimited).toBe(true);
        });
    });

    describe('Error Message Formats', () => {
        it('should have consistent error message format', async () => {
            axios.get.mockRejectedValue(new Error('Test Error'));

            const response = await request(app)
                .get('/api/rates/usd-jpy')
                .expect(500);

            expect(response.body.error).toBe('Failed to fetch exchange rate');
        });

        it('should not expose internal error details', async () => {
            const internalError = new Error('Connection to database failed at 192.168.1.1');
            axios.get.mockRejectedValue(internalError);

            const response = await request(app)
                .get('/api/rates/usd-jpy')
                .expect(500);

            // Should not contain internal details
            expect(response.body.error).toBe('Failed to fetch exchange rate');
            expect(response.body.error).not.toContain('192.168.1.1');
            expect(response.body.error).not.toContain('database');
        });
    });

    describe('Timestamp Format Validation', () => {
        it('should use consistent ISO 8601 format', async () => {
            axios.get.mockResolvedValue({
                data: { conversion_rate: 150.25 }
            });

            const response = await request(app)
                .get('/api/rates/usd-jpy')
                .expect(200);

            // Validate ISO 8601 format
            const timestamp = new Date(response.body.timestamp);
            expect(timestamp.toISOString()).toBe(response.body.timestamp);
        });

        it('should have timestamps close to current time', async () => {
            axios.get.mockResolvedValue({
                data: { conversion_rate: 150.25 }
            });

            const before = Date.now();
            const response = await request(app)
                .get('/api/rates/usd-jpy')
                .expect(200);
            const after = Date.now();

            const responseTime = new Date(response.body.timestamp).getTime();
            expect(responseTime).toBeGreaterThanOrEqual(before);
            expect(responseTime).toBeLessThanOrEqual(after + 1000); // Allow 1s tolerance
        });
    });
});