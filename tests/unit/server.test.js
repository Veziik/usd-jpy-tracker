const USDJPYApiServer = require('../../backend/server');
const axios = require('axios');

jest.mock('axios');

describe('USDJPYApiServer Unit Tests', () => {
    let server;
    let mockExit;

    beforeEach(() => {
        server = new USDJPYApiServer(8002);
        jest.clearAllMocks();
        mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {});
    });

    afterEach(async () => {
        await server.stop();
        mockExit.mockRestore();
    });

    describe('Constructor', () => {
        it('should initialize with default port', () => {
            const defaultServer = new USDJPYApiServer();
            expect(defaultServer.port).toBe(8001);
        });

        it('should initialize with custom port', () => {
            expect(server.port).toBe(8002);
        });

        it('should set API key from environment or use default', () => {
            expect(server.apiKey).toBe('demo-key');
        });

        it('should set correct base URL', () => {
            expect(server.baseUrl).toBe('https://v6.exchangerate-api.com/v6');
        });
    });

    describe('fetchUSDJPYRate', () => {
        it('should return rate when API response is valid', async () => {
            axios.get.mockResolvedValue({
                data: { conversion_rate: 150.25 }
            });

            const rate = await server.fetchUSDJPYRate();
            expect(rate).toBe(150.25);
        });

        it('should throw error when API response is invalid', async () => {
            axios.get.mockResolvedValue({
                data: { invalid: 'response' }
            });

            await expect(server.fetchUSDJPYRate()).rejects.toThrow('Invalid API response format');
        });

        it('should throw error when external API is unavailable', async () => {
            const error = new Error('Network error');
            error.code = 'ENOTFOUND';
            axios.get.mockRejectedValue(error);

            await expect(server.fetchUSDJPYRate()).rejects.toThrow('External API unavailable');
        });

        it('should throw error on timeout', async () => {
            const error = new Error('Timeout');
            error.code = 'TIMEOUT';
            axios.get.mockRejectedValue(error);

            await expect(server.fetchUSDJPYRate()).rejects.toThrow('External API unavailable');
        });

        it('should propagate other errors', async () => {
            const error = new Error('Unknown error');
            axios.get.mockRejectedValue(error);

            await expect(server.fetchUSDJPYRate()).rejects.toThrow('Unknown error');
        });

        it('should call axios with correct URL and timeout', async () => {
            axios.get.mockResolvedValue({
                data: { conversion_rate: 150.25 }
            });

            await server.fetchUSDJPYRate();
            
            expect(axios.get).toHaveBeenCalledWith(
                'https://v6.exchangerate-api.com/v6/demo-key/pair/USD/JPY',
                { timeout: 5000 }
            );
        });
    });

    describe('start', () => {
        it('should return a promise that resolves with server instance', async () => {
            const result = await server.start();
            expect(result).toBeDefined();
            expect(result.listening).toBe(true);
        });

        it('should start server on specified port', async () => {
            await server.start();
            const address = server.server.address();
            expect(address.port).toBe(8002);
        });
    });

    describe('stop', () => {
        it('should close server when running', async () => {
            await server.start();
            await server.stop();
            expect(server.server.listening).toBe(false);
        });

        it('should resolve immediately when server not running', async () => {
            await expect(server.stop()).resolves.toBeUndefined();
        });
    });

    describe('setupMiddleware', () => {
        it('should configure CORS middleware', () => {
            const useSpy = jest.spyOn(server.app, 'use');
            server.setupMiddleware();
            
            const calls = useSpy.mock.calls;
            expect(calls.some(call => call[0].name === 'corsMiddleware')).toBe(true);
        });

        it('should configure JSON middleware', () => {
            const useSpy = jest.spyOn(server.app, 'use');
            server.setupMiddleware();
            
            const calls = useSpy.mock.calls;
            expect(calls.some(call => call[0].name === 'jsonParser')).toBe(true);
        });

        it('should configure rate limiting for /api/ routes', () => {
            const useSpy = jest.spyOn(server.app, 'use');
            server.setupMiddleware();
            
            const apiLimiterCall = useSpy.mock.calls.find(call => call[0] === '/api/');
            expect(apiLimiterCall).toBeDefined();
        });
    });

    describe('setupRoutes', () => {
        it('should register health endpoint', () => {
            const getSpy = jest.spyOn(server.app, 'get');
            server.setupRoutes();
            
            const healthRoute = getSpy.mock.calls.find(call => call[0] === '/health');
            expect(healthRoute).toBeDefined();
        });

        it('should register USD/JPY rate endpoint', () => {
            const getSpy = jest.spyOn(server.app, 'get');
            server.setupRoutes();
            
            const rateRoute = getSpy.mock.calls.find(call => call[0] === '/api/rates/usd-jpy');
            expect(rateRoute).toBeDefined();
        });
    });

    describe('Environment variable handling', () => {
        it('should use environment API key when available', () => {
            process.env.EXCHANGE_API_KEY = 'test-api-key';
            const envServer = new USDJPYApiServer();
            expect(envServer.apiKey).toBe('test-api-key');
            delete process.env.EXCHANGE_API_KEY;
        });
    });
});