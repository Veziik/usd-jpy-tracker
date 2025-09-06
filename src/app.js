class USDJPYApp {
    constructor() {
        this.rateFetcher = new RateFetcher();
        this.wakeLockManager = new WakeLockManager();
        this.elements = {
            rateValue: document.getElementById('rate-value'),
            apiStatus: document.getElementById('api-status-text'),
            updateTime: document.getElementById('update-time'),
            wakeStatus: document.getElementById('wake-status-text')
        };
        this.retryCount = 0;
        this.maxRetries = 3;
    }

    async initialize() {
        try {
            // Initialize wake lock
            await this.wakeLockManager.initialize();
            
            // Start rate fetching
            this.startRateFetching();
            
            // Handle page visibility changes
            this.setupVisibilityHandler();
            
            console.log('USD/JPY App initialized successfully');
        } catch (error) {
            console.error('App initialization failed:', error);
            this.updateApiStatus('Initialization failed', 'error');
        }
    }

    startRateFetching() {
        this.rateFetcher.startAutoRefresh(
            (data) => this.handleRateSuccess(data),
            (error) => this.handleRateError(error)
        );
    }

    handleRateSuccess(data) {
        this.retryCount = 0; // Reset retry count on success
        
        // Update rate display
        this.elements.rateValue.textContent = `${data.rate.toFixed(2)} JPY`;
        
        // Update status
        this.updateApiStatus('Connected', 'success');
        
        // Update timestamp
        const updateTime = new Date(data.timestamp);
        this.elements.updateTime.textContent = this.formatTime(updateTime);
        
        console.log(`Rate updated: 1 USD = ${data.rate} JPY`);
    }

    handleRateError(error) {
        console.error('Rate fetch error:', error.message);
        
        this.retryCount++;
        
        if (this.retryCount <= this.maxRetries) {
            this.updateApiStatus(`Retrying... (${this.retryCount}/${this.maxRetries})`, 'warning');
        } else {
            this.updateApiStatus('Connection failed', 'error');
            this.elements.rateValue.textContent = 'Unavailable';
        }
    }

    updateApiStatus(message, type) {
        this.elements.apiStatus.textContent = message;
        this.elements.apiStatus.className = `status-${type}`;
    }

    formatTime(date) {
        return date.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    setupVisibilityHandler() {
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                // Restart fetching when page becomes visible
                this.rateFetcher.stopAutoRefresh();
                this.startRateFetching();
            } else {
                // Stop fetching when page is hidden
                this.rateFetcher.stopAutoRefresh();
            }
        });
    }

    destroy() {
        this.rateFetcher.stopAutoRefresh();
        this.wakeLockManager.release();
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.usdJpyApp = new USDJPYApp();
    window.usdJpyApp.initialize();
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (window.usdJpyApp) {
        window.usdJpyApp.destroy();
    }
});