class WakeLockManager {
    constructor() {
        this.wakeLock = null;
        this.statusElement = document.getElementById('wake-status-text');
        this.isSupported = Boolean(navigator && 'wakeLock' in navigator);
    }

    async initialize() {
        if (!this.isSupported) {
            this.updateStatus('Not supported');
            console.warn('Wake Lock API not supported');
            return false;
        }

        try {
            await this.requestWakeLock();
            this.setupVisibilityHandler();
            return true;
        } catch (error) {
            console.error('Wake lock initialization failed:', error);
            this.updateStatus('Error');
            return false;
        }
    }

    async requestWakeLock() {
        try {
            this.wakeLock = await navigator.wakeLock.request('screen');
            this.updateStatus('Active');
            console.log('Wake lock activated');
        } catch (error) {
            throw new Error(`Wake lock request failed: ${error.message}`);
        }
    }

    setupVisibilityHandler() {
        document.addEventListener('visibilitychange', async () => {
            if (document.visibilityState === 'visible' && !this.wakeLock) {
                try {
                    await this.requestWakeLock();
                } catch (error) {
                    // Silently handle errors in visibility handler
                }
            }
        });
    }

    updateStatus(status) {
        if (this.statusElement) {
            this.statusElement.textContent = status;
        }
    }

    async release() {
        if (this.wakeLock) {
            try {
                await this.wakeLock.release();
            } catch (error) {
                // Silently handle release errors
            }
            this.wakeLock = null;
            this.updateStatus('Released');
        }
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    const manager = new WakeLockManager();
    manager.initialize();
});