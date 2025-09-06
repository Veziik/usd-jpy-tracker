/**
 * @jest-environment jsdom
 */

const fs = require('fs');
const path = require('path');

// Load the RateFetcher class
const rateFetcherCode = fs.readFileSync(
    path.join(__dirname, '../../src/rate-fetcher.js'),
    'utf-8'
);
eval(rateFetcherCode);

describe('RateFetcher Unit Tests', () => {
    let rateFetcher;
    let mockFetch;

    beforeEach(() => {
        rateFetcher = new RateFetcher();
        
        // Mock fetch
        mockFetch = jest.fn();
        global.fetch = mockFetch;
        
        // Mock setTimeout and clearTimeout
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.clearAllTimers();
        jest.clearAllMocks();
        jest.useRealTimers();
    });

    describe('Constructor', () => {
        it('should initialize with default values', () => {
            expect(rateFetcher.apiUrl).toBe('http://localhost:8001');
            expect(rateFetcher.endpoint).toBe('/api/rates/usd-jpy');
            expect(rateFetcher.refreshInterval).toBe(30000);
            expect(rateFetcher.timeoutMs).toBe(5000);
            expect(rateFetcher.intervalId).toBeNull();
            expect(rateFetcher.lastSuccessfulFetch).toBeNull();
        });

        it('should accept custom API URL', () => {
            const customFetcher = new RateFetcher('http://custom:9000');
            expect(customFetcher.apiUrl).toBe('http://custom:9000');
        });
    });

    describe('fetchRate', () => {
        it('should successfully fetch rate data', async () => {
            const mockResponse = {
                ok: true,
                json: jest.fn().mockResolvedValue({
                    success: true,
                    rate: 150.25,
                    timestamp: '2024-01-15T10:30:00.000Z',
                    source: 'exchangerate-api.com'
                })
            };
            mockFetch.mockResolvedValue(mockResponse);

            const result = await rateFetcher.fetchRate();

            expect(result).toEqual({
                rate: 150.25,
                timestamp: '2024-01-15T10:30:00.000Z',
                source: 'exchangerate-api.com'
            });
            expect(rateFetcher.lastSuccessfulFetch).toBeInstanceOf(Date);
        });

        it('should handle HTTP error responses', async () => {
            const mockResponse = {
                ok: false,
                status: 500,
                statusText: 'Internal Server Error'
            };
            mockFetch.mockResolvedValue(mockResponse);

            await expect(rateFetcher.fetchRate()).rejects.toThrow('HTTP 500: Internal Server Error');
        });

        it('should handle invalid API response format', async () => {
            const mockResponse = {
                ok: true,
                json: jest.fn().mockResolvedValue({
                    success: false,
                    error: 'Invalid request'
                })
            };
            mockFetch.mockResolvedValue(mockResponse);

            await expect(rateFetcher.fetchRate()).rejects.toThrow('Invalid API response format');
        });

        it('should handle missing rate in response', async () => {
            const mockResponse = {
                ok: true,
                json: jest.fn().mockResolvedValue({
                    success: true,
                    timestamp: '2024-01-15T10:30:00.000Z'
                })
            };
            mockFetch.mockResolvedValue(mockResponse);

            await expect(rateFetcher.fetchRate()).rejects.toThrow('Invalid API response format');
        });

        it('should handle network failures', async () => {
            const networkError = new Error('Failed to fetch');
            mockFetch.mockRejectedValue(networkError);

            await expect(rateFetcher.fetchRate()).rejects.toThrow('Cannot connect to API server');
        });

        it('should handle timeout errors', async () => {
            const abortError = new Error('Aborted');
            abortError.name = 'AbortError';
            mockFetch.mockRejectedValue(abortError);

            await expect(rateFetcher.fetchRate()).rejects.toThrow('Request timeout - API server not responding');
        });

        it('should set correct request headers', async () => {
            const mockResponse = {
                ok: true,
                json: jest.fn().mockResolvedValue({
                    success: true,
                    rate: 150.25,
                    timestamp: '2024-01-15T10:30:00.000Z',
                    source: 'exchangerate-api.com'
                })
            };
            mockFetch.mockResolvedValue(mockResponse);

            await rateFetcher.fetchRate();

            expect(mockFetch).toHaveBeenCalledWith(
                'http://localhost:8001/api/rates/usd-jpy',
                expect.objectContaining({
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json',
                        'Content-Type': 'application/json'
                    }
                })
            );
        });

        it('should handle timeout with AbortController', async () => {
            const mockResponse = {
                ok: true,
                json: jest.fn().mockResolvedValue({
                    success: true,
                    rate: 150.25,
                    timestamp: '2024-01-15T10:30:00.000Z',
                    source: 'exchangerate-api.com'
                })
            };
            
            mockFetch.mockImplementation(() => {
                return new Promise((resolve) => {
                    setTimeout(() => resolve(mockResponse), 10000);
                });
            });

            const fetchPromise = rateFetcher.fetchRate();
            
            // Fast-forward timer to trigger timeout
            jest.advanceTimersByTime(5000);
            
            // Create an AbortError for the timeout
            const abortError = new Error('Aborted');
            abortError.name = 'AbortError';
            mockFetch.mockRejectedValue(abortError);
            
            await expect(fetchPromise).rejects.toThrow('Request timeout - API server not responding');
        });
    });

    describe('startAutoRefresh', () => {
        it('should fetch immediately and set up interval', async () => {
            const mockResponse = {
                ok: true,
                json: jest.fn().mockResolvedValue({
                    success: true,
                    rate: 150.25,
                    timestamp: '2024-01-15T10:30:00.000Z',
                    source: 'exchangerate-api.com'
                })
            };
            mockFetch.mockResolvedValue(mockResponse);

            const onSuccess = jest.fn();
            const onError = jest.fn();

            rateFetcher.startAutoRefresh(onSuccess, onError);

            // Wait for initial fetch
            await Promise.resolve();
            await Promise.resolve();

            expect(onSuccess).toHaveBeenCalledWith({
                rate: 150.25,
                timestamp: '2024-01-15T10:30:00.000Z',
                source: 'exchangerate-api.com'
            });
            expect(rateFetcher.intervalId).toBeDefined();
        });

        it('should call onError when fetch fails', async () => {
            mockFetch.mockRejectedValue(new Error('Network error'));

            const onSuccess = jest.fn();
            const onError = jest.fn();

            rateFetcher.startAutoRefresh(onSuccess, onError);

            // Wait for initial fetch
            await Promise.resolve();
            await Promise.resolve();

            expect(onError).toHaveBeenCalledWith(expect.any(Error));
            expect(onSuccess).not.toHaveBeenCalled();
        });

        it('should refresh at specified interval', async () => {
            const mockResponse = {
                ok: true,
                json: jest.fn().mockResolvedValue({
                    success: true,
                    rate: 150.25,
                    timestamp: '2024-01-15T10:30:00.000Z',
                    source: 'exchangerate-api.com'
                })
            };
            mockFetch.mockResolvedValue(mockResponse);

            const onSuccess = jest.fn();
            const onError = jest.fn();

            rateFetcher.startAutoRefresh(onSuccess, onError);

            // Wait for initial fetch
            await Promise.resolve();
            await Promise.resolve();

            expect(onSuccess).toHaveBeenCalledTimes(1);

            // Advance timer to trigger refresh
            jest.advanceTimersByTime(30000);
            await Promise.resolve();
            await Promise.resolve();

            expect(onSuccess).toHaveBeenCalledTimes(2);
        });
    });

    describe('stopAutoRefresh', () => {
        it('should clear interval when active', () => {
            rateFetcher.intervalId = setInterval(() => {}, 1000);
            const clearIntervalSpy = jest.spyOn(global, 'clearInterval');

            rateFetcher.stopAutoRefresh();

            expect(clearIntervalSpy).toHaveBeenCalled();
            expect(rateFetcher.intervalId).toBeNull();
        });

        it('should handle when no interval is active', () => {
            rateFetcher.intervalId = null;
            const clearIntervalSpy = jest.spyOn(global, 'clearInterval');

            rateFetcher.stopAutoRefresh();

            expect(clearIntervalSpy).not.toHaveBeenCalled();
            expect(rateFetcher.intervalId).toBeNull();
        });
    });

    describe('getLastFetchTime', () => {
        it('should return null initially', () => {
            expect(rateFetcher.getLastFetchTime()).toBeNull();
        });

        it('should return last successful fetch time', async () => {
            const mockResponse = {
                ok: true,
                json: jest.fn().mockResolvedValue({
                    success: true,
                    rate: 150.25,
                    timestamp: '2024-01-15T10:30:00.000Z',
                    source: 'exchangerate-api.com'
                })
            };
            mockFetch.mockResolvedValue(mockResponse);

            await rateFetcher.fetchRate();

            const lastFetchTime = rateFetcher.getLastFetchTime();
            expect(lastFetchTime).toBeInstanceOf(Date);
        });

        it('should not update on failed fetch', async () => {
            mockFetch.mockRejectedValue(new Error('Network error'));

            try {
                await rateFetcher.fetchRate();
            } catch (e) {
                // Expected error
            }

            expect(rateFetcher.getLastFetchTime()).toBeNull();
        });
    });
});