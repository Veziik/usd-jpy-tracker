class RateFetcher {
    constructor(apiUrl = 'http://localhost:8001') {
        this.apiUrl = apiUrl;
        this.endpoint = '/api/rates/usd-jpy';
        this.refreshInterval = 30000; // 30 seconds
        this.timeoutMs = 5000; // 5 second timeout
        this.intervalId = null;
        this.lastSuccessfulFetch = null;
    }

    async fetchRate() {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

        try {
            const response = await fetch(`${this.apiUrl}${this.endpoint}`, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            
            if (!data.success || typeof data.rate !== 'number') {
                throw new Error('Invalid API response format');
            }

            this.lastSuccessfulFetch = new Date();
            return {
                rate: data.rate,
                timestamp: data.timestamp,
                source: data.source
            };
        } catch (error) {
            clearTimeout(timeoutId);
            
            if (error.name === 'AbortError') {
                throw new Error('Request timeout - API server not responding');
            }
            
            if (error.message.includes('Failed to fetch')) {
                throw new Error('Cannot connect to API server');
            }
            
            throw error;
        }
    }

    startAutoRefresh(onSuccess, onError) {
        // Initial fetch
        this.fetchRate()
            .then(onSuccess)
            .catch(onError);

        // Set up interval for subsequent fetches
        this.intervalId = setInterval(() => {
            this.fetchRate()
                .then(onSuccess)
                .catch(onError);
        }, this.refreshInterval);
    }

    stopAutoRefresh() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    }

    getLastFetchTime() {
        return this.lastSuccessfulFetch;
    }
}