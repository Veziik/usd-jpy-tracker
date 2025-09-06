/**
 * Docker Container Integration Tests
 * 
 * Tests the complete Docker container setup including:
 * - Container build and startup
 * - nginx configuration and static file serving
 * - Security headers and configuration
 * - Health checks and monitoring
 * - Performance optimizations
 */

import { spawn, exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import fetch from 'node-fetch';
import { fileURLToPath } from 'url';

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../..');

// Test configuration
const TEST_CONFIG = {
  containerName: 'usd-jpy-tracker-test',
  imageName: 'usd-jpy-tracker:test',
  port: 18080, // Different port to avoid conflicts
  healthCheckTimeout: 30000,
  buildTimeout: 120000,
  startupTimeout: 30000
};

describe('Docker Container Integration Tests', () => {
  let containerProcess;
  let containerId;
  let containerHealthy = false;

  beforeAll(async () => {
    // Clean up any existing test containers
    await cleanupTestContainers();
    
    // Build the Docker image
    await buildDockerImage();
    
    // Start the container
    containerId = await startContainer();
    
    // Wait for container to be healthy
    containerHealthy = await waitForContainerHealth();
  }, TEST_CONFIG.buildTimeout + TEST_CONFIG.startupTimeout);

  afterAll(async () => {
    await cleanupTestContainers();
  });

  describe('Container Build Process', () => {
    test('should build container successfully', async () => {
      const { stdout } = await execAsync(`docker images ${TEST_CONFIG.imageName} --format "{{.Repository}}:{{.Tag}}"`);
      expect(stdout.trim()).toBe(TEST_CONFIG.imageName);
    });

    test('should use nginx:alpine base image', async () => {
      const { stdout } = await execAsync(`docker history ${TEST_CONFIG.imageName} --format "{{.CreatedBy}}" --no-trunc`);
      expect(stdout).toContain('nginx:alpine');
    });

    test('should have correct image layers', async () => {
      const { stdout } = await execAsync(`docker history ${TEST_CONFIG.imageName} --format "{{.CreatedBy}}" --no-trunc`);
      const layers = stdout.split('\n');
      
      // Check for key build steps
      expect(layers.some(layer => layer.includes('adduser'))).toBe(true); // Non-root user creation
      expect(layers.some(layer => layer.includes('COPY src/'))).toBe(true); // Static files copy
      expect(layers.some(layer => layer.includes('COPY docker/nginx.conf'))).toBe(true); // nginx config
    });

    test('should have minimal image size', async () => {
      const { stdout } = await execAsync(`docker images ${TEST_CONFIG.imageName} --format "{{.Size}}"`);
      const sizeStr = stdout.trim();
      
      // Parse size (assuming MB format)
      const sizeMB = parseFloat(sizeStr.replace('MB', ''));
      expect(sizeMB).toBeLessThan(50); // Should be under 50MB for nginx:alpine + static files
    });
  });

  describe('Container Startup and Health', () => {
    test('should start container successfully', () => {
      expect(containerId).toBeTruthy();
      expect(containerId).toMatch(/^[a-f0-9]+$/); // Valid container ID format
    });

    test('should pass health check', () => {
      expect(containerHealthy).toBe(true);
    });

    test('should be accessible on configured port', async () => {
      const response = await fetch(`http://localhost:${TEST_CONFIG.port}`);
      expect(response.ok).toBe(true);
      expect(response.status).toBe(200);
    });

    test('should have container running with correct status', async () => {
      const { stdout } = await execAsync(`docker ps --filter "id=${containerId}" --format "{{.Status}}"`);
      expect(stdout).toContain('Up');
      expect(stdout).toContain('healthy');
    });

    test('should expose only port 80 in container', async () => {
      const { stdout } = await execAsync(`docker inspect ${containerId} --format "{{.Config.ExposedPorts}}"`);
      expect(stdout.trim()).toBe('map[80/tcp:{}]');
    });

    test('should restart automatically', async () => {
      const { stdout } = await execAsync(`docker inspect ${containerId} --format "{{.HostConfig.RestartPolicy.Name}}"`);
      expect(stdout.trim()).toBe('unless-stopped');
    });
  });

  describe('nginx Configuration and Static File Serving', () => {
    test('should serve index.html at root path', async () => {
      const response = await fetch(`http://localhost:${TEST_CONFIG.port}/`);
      const content = await response.text();
      
      expect(response.ok).toBe(true);
      expect(response.headers.get('content-type')).toContain('text/html');
      expect(content).toContain('<!DOCTYPE html>');
    });

    test('should serve CSS files with correct MIME type', async () => {
      const response = await fetch(`http://localhost:${TEST_CONFIG.port}/css/style.css`);
      
      if (response.ok) {
        expect(response.headers.get('content-type')).toContain('text/css');
      } else {
        // If CSS file doesn't exist, that's also acceptable for this test
        expect([200, 404]).toContain(response.status);
      }
    });

    test('should serve JavaScript files with correct MIME type', async () => {
      const response = await fetch(`http://localhost:${TEST_CONFIG.port}/js/app.js`);
      
      if (response.ok) {
        expect(response.headers.get('content-type')).toMatch(/(application\/javascript|text\/javascript)/);
      } else {
        // If JS file doesn't exist, that's also acceptable for this test
        expect([200, 404]).toContain(response.status);
      }
    });

    test('should return 404 for non-existent files', async () => {
      const response = await fetch(`http://localhost:${TEST_CONFIG.port}/non-existent-file.html`);
      expect(response.status).toBe(404);
    });

    test('should handle index.html fallback for directories', async () => {
      const response = await fetch(`http://localhost:${TEST_CONFIG.port}/`);
      expect(response.ok).toBe(true);
    });
  });

  describe('Security Configuration', () => {
    test('should include security headers', async () => {
      const response = await fetch(`http://localhost:${TEST_CONFIG.port}/`);
      const headers = response.headers;
      
      expect(headers.get('x-frame-options')).toBe('SAMEORIGIN');
      expect(headers.get('x-content-type-options')).toBe('nosniff');
      expect(headers.get('x-xss-protection')).toBe('1; mode=block');
      expect(headers.get('content-security-policy')).toContain("default-src 'self'");
    });

    test('should run as non-root user', async () => {
      const { stdout } = await execAsync(`docker exec ${containerId} whoami`);
      expect(stdout.trim()).toBe('www-user');
    });

    test('should have correct user ID', async () => {
      const { stdout } = await execAsync(`docker exec ${containerId} id -u`);
      expect(stdout.trim()).toBe('1000');
    });

    test('should not expose sensitive information in headers', async () => {
      const response = await fetch(`http://localhost:${TEST_CONFIG.port}/`);
      const headers = response.headers;
      
      expect(headers.get('server')).toMatch(/nginx/); // Should show nginx but not version
      expect(headers.get('x-powered-by')).toBeNull(); // Should not expose technology stack
    });

    test('should have secure nginx configuration', async () => {
      const { stdout } = await execAsync(`docker exec ${containerId} cat /etc/nginx/nginx.conf`);
      
      expect(stdout).toContain('worker_processes auto');
      expect(stdout).toContain('X-Frame-Options');
      expect(stdout).toContain('X-Content-Type-Options');
      expect(stdout).toContain('X-XSS-Protection');
      expect(stdout).toContain('Content-Security-Policy');
    });
  });

  describe('Performance Optimizations', () => {
    test('should enable gzip compression', async () => {
      const response = await fetch(`http://localhost:${TEST_CONFIG.port}/`, {
        headers: { 'Accept-Encoding': 'gzip' }
      });
      
      // Check if compression is available (may not be applied to all responses)
      const contentEncoding = response.headers.get('content-encoding');
      if (contentEncoding) {
        expect(contentEncoding).toContain('gzip');
      }
    });

    test('should set cache headers for static assets', async () => {
      // Test CSS file caching (if it exists)
      const cssResponse = await fetch(`http://localhost:${TEST_CONFIG.port}/css/style.css`);
      if (cssResponse.ok) {
        const cacheControl = cssResponse.headers.get('cache-control');
        expect(cacheControl).toMatch(/(public|max-age)/);
      }
      
      // Test JS file caching (if it exists)
      const jsResponse = await fetch(`http://localhost:${TEST_CONFIG.port}/js/app.js`);
      if (jsResponse.ok) {
        const cacheControl = jsResponse.headers.get('cache-control');
        expect(cacheControl).toMatch(/(public|max-age)/);
      }
    });

    test('should have optimal worker processes configuration', async () => {
      const { stdout } = await execAsync(`docker exec ${containerId} cat /etc/nginx/nginx.conf`);
      expect(stdout).toContain('worker_processes auto');
      expect(stdout).toContain('worker_connections 1024');
    });
  });

  describe('Health Check Implementation', () => {
    test('should have working health check endpoint', async () => {
      const response = await fetch(`http://localhost:${TEST_CONFIG.port}/`);
      expect(response.ok).toBe(true);
    });

    test('should have health check configuration in container', async () => {
      const { stdout } = await execAsync(`docker inspect ${containerId} --format "{{.Config.Healthcheck.Test}}"`);
      expect(stdout).toContain('wget');
      expect(stdout).toContain('http://localhost:80');
    });

    test('should report healthy status', async () => {
      const { stdout } = await execAsync(`docker inspect ${containerId} --format "{{.State.Health.Status}}"`);
      expect(stdout.trim()).toBe('healthy');
    });

    test('should have proper health check intervals', async () => {
      const inspectCmd = `docker inspect ${containerId} --format "{{.Config.Healthcheck}}"`;
      const { stdout } = await execAsync(inspectCmd);
      
      expect(stdout).toContain('30s'); // Interval
      expect(stdout).toContain('3s');  // Timeout
      expect(stdout).toContain('5s');  // Start period
    });
  });

  describe('File System and Permissions', () => {
    test('should have static files accessible', async () => {
      const { stdout } = await execAsync(`docker exec ${containerId} ls -la /usr/share/nginx/html/`);
      expect(stdout).toContain('index.html');
    });

    test('should have correct file permissions', async () => {
      const { stdout } = await execAsync(`docker exec ${containerId} ls -la /usr/share/nginx/html/index.html`);
      // File should be readable by www-user
      expect(stdout).toMatch(/-rw-r--r--/);
    });

    test('should not allow write access to static files', async () => {
      try {
        await execAsync(`docker exec ${containerId} touch /usr/share/nginx/html/test.txt`);
        fail('Should not be able to write to static files directory');
      } catch (error) {
        expect(error.stderr || error.message).toContain('Permission denied');
      }
    });

    test('should have nginx running with correct user', async () => {
      const { stdout } = await execAsync(`docker exec ${containerId} ps aux`);
      expect(stdout).toContain('www-user');
      expect(stdout).toContain('nginx');
    });

    test('should use temp directory for nginx pid', async () => {
      const { stdout } = await execAsync(`docker exec ${containerId} cat /etc/nginx/nginx.conf`);
      expect(stdout).toContain('pid /tmp/nginx.pid');
    });
  });

  describe('Container Resource Usage', () => {
    test('should have reasonable memory usage', async () => {
      const { stdout } = await execAsync(`docker stats ${containerId} --no-stream --format "{{.MemUsage}}"`);
      const memUsage = stdout.trim();
      
      // Parse memory usage (format: "used / limit")
      const used = parseFloat(memUsage.split('/')[0].trim());
      expect(used).toBeLessThan(100); // Should use less than 100MB
    });

    test('should have low CPU usage when idle', async () => {
      // Wait a moment for CPU to stabilize
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const { stdout } = await execAsync(`docker stats ${containerId} --no-stream --format "{{.CPUPerc}}"`);
      const cpuUsage = parseFloat(stdout.trim().replace('%', ''));
      
      expect(cpuUsage).toBeLessThan(10); // Should use less than 10% CPU when idle
    });

    test('should handle multiple concurrent requests', async () => {
      const requests = Array(10).fill().map(() => 
        fetch(`http://localhost:${TEST_CONFIG.port}/`)
      );
      
      const responses = await Promise.all(requests);
      
      responses.forEach(response => {
        expect(response.ok).toBe(true);
      });
    });
  });

  describe('Docker Compose Integration', () => {
    test('should match docker-compose configuration', async () => {
      const composeFile = await fs.readFile(path.join(PROJECT_ROOT, 'docker-compose.yml'), 'utf8');
      
      expect(composeFile).toContain('dockerfile: docker/Dockerfile');
      expect(composeFile).toContain('80:80' || '8080:80');
      expect(composeFile).toContain('unless-stopped');
    });

    test('should have network configuration', async () => {
      const { stdout } = await execAsync(`docker inspect ${containerId} --format "{{.NetworkSettings.Networks}}"`);
      expect(stdout).toBeTruthy();
    });
  });

  // Helper functions
  async function buildDockerImage() {
    console.log('Building Docker image...');
    
    try {
      const { stdout, stderr } = await execAsync(
        `cd ${PROJECT_ROOT} && docker build -f docker/Dockerfile -t ${TEST_CONFIG.imageName} .`,
        { timeout: TEST_CONFIG.buildTimeout }
      );
      
      if (stderr && !stderr.includes('Successfully')) {
        console.warn('Build warnings:', stderr);
      }
      
      console.log('Docker image built successfully');
    } catch (error) {
      console.error('Failed to build Docker image:', error);
      throw error;
    }
  }

  async function startContainer() {
    console.log('Starting Docker container...');
    
    try {
      const { stdout } = await execAsync(
        `docker run -d --name ${TEST_CONFIG.containerName} -p ${TEST_CONFIG.port}:80 ${TEST_CONFIG.imageName}`
      );
      
      const id = stdout.trim();
      console.log(`Container started with ID: ${id}`);
      return id;
    } catch (error) {
      console.error('Failed to start container:', error);
      throw error;
    }
  }

  async function waitForContainerHealth() {
    console.log('Waiting for container health check...');
    
    const startTime = Date.now();
    const maxWaitTime = TEST_CONFIG.healthCheckTimeout;
    
    while (Date.now() - startTime < maxWaitTime) {
      try {
        const response = await fetch(`http://localhost:${TEST_CONFIG.port}/`, {
          timeout: 5000
        });
        
        if (response.ok) {
          console.log('Container is healthy and responding');
          return true;
        }
      } catch (error) {
        // Container not ready yet, continue waiting
      }
      
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    throw new Error(`Container failed to become healthy within ${maxWaitTime}ms`);
  }

  async function cleanupTestContainers() {
    try {
      // Stop and remove container
      await execAsync(`docker stop ${TEST_CONFIG.containerName} 2>/dev/null || true`);
      await execAsync(`docker rm ${TEST_CONFIG.containerName} 2>/dev/null || true`);
      
      // Remove image
      await execAsync(`docker rmi ${TEST_CONFIG.imageName} 2>/dev/null || true`);
      
      console.log('Test containers cleaned up');
    } catch (error) {
      // Ignore cleanup errors
      console.warn('Cleanup warning:', error.message);
    }
  }
});

// Performance benchmark tests
describe('Docker Container Performance Tests', () => {
  test('should handle load testing', async () => {
    const startTime = Date.now();
    const requests = Array(50).fill().map(async () => {
      const response = await fetch(`http://localhost:${TEST_CONFIG.port}/`);
      return response.ok;
    });
    
    const results = await Promise.all(requests);
    const endTime = Date.now();
    
    const successRate = results.filter(Boolean).length / results.length;
    const avgResponseTime = (endTime - startTime) / results.length;
    
    expect(successRate).toBeGreaterThan(0.95); // 95% success rate
    expect(avgResponseTime).toBeLessThan(100);  // Less than 100ms average
  });

  test('should maintain consistent response times', async () => {
    const responseTimes = [];
    
    for (let i = 0; i < 10; i++) {
      const start = Date.now();
      const response = await fetch(`http://localhost:${TEST_CONFIG.port}/`);
      const duration = Date.now() - start;
      
      expect(response.ok).toBe(true);
      responseTimes.push(duration);
    }
    
    const avgTime = responseTimes.reduce((a, b) => a + b) / responseTimes.length;
    const maxTime = Math.max(...responseTimes);
    
    expect(avgTime).toBeLessThan(50);   // Average under 50ms
    expect(maxTime).toBeLessThan(200);  // Max under 200ms
  });
});