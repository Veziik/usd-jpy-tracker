/**
 * Docker Test Utilities
 * 
 * Helper functions and utilities for Docker integration testing
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import fetch from 'node-fetch';

const execAsync = promisify(exec);

export class DockerTestUtils {
  static async waitForContainer(port, timeout = 30000, interval = 1000) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout) {
      try {
        const response = await fetch(`http://localhost:${port}`, {
          timeout: 5000
        });
        
        if (response.ok) {
          return true;
        }
      } catch (error) {
        // Continue waiting
      }
      
      await new Promise(resolve => setTimeout(resolve, interval));
    }
    
    throw new Error(`Container did not become ready within ${timeout}ms`);
  }

  static async getContainerInfo(containerId) {
    try {
      const { stdout } = await execAsync(`docker inspect ${containerId}`);
      return JSON.parse(stdout)[0];
    } catch (error) {
      throw new Error(`Failed to get container info: ${error.message}`);
    }
  }

  static async getContainerLogs(containerId, lines = 100) {
    try {
      const { stdout } = await execAsync(`docker logs --tail ${lines} ${containerId}`);
      return stdout;
    } catch (error) {
      throw new Error(`Failed to get container logs: ${error.message}`);
    }
  }

  static async getContainerStats(containerId) {
    try {
      const { stdout } = await execAsync(`docker stats ${containerId} --no-stream --format "{{json .}}"`);
      return JSON.parse(stdout);
    } catch (error) {
      throw new Error(`Failed to get container stats: ${error.message}`);
    }
  }

  static async getImageInfo(imageName) {
    try {
      const { stdout } = await execAsync(`docker inspect ${imageName}`);
      return JSON.parse(stdout)[0];
    } catch (error) {
      throw new Error(`Failed to get image info: ${error.message}`);
    }
  }

  static async getImageLayers(imageName) {
    try {
      const { stdout } = await execAsync(`docker history ${imageName} --format "{{json .}}"`);
      const layers = stdout.trim().split('\n').map(line => JSON.parse(line));
      return layers;
    } catch (error) {
      throw new Error(`Failed to get image layers: ${error.message}`);
    }
  }

  static async execInContainer(containerId, command) {
    try {
      const { stdout, stderr } = await execAsync(`docker exec ${containerId} ${command}`);
      return { stdout, stderr };
    } catch (error) {
      throw new Error(`Failed to execute command in container: ${error.message}`);
    }
  }

  static async copyFromContainer(containerId, srcPath, destPath) {
    try {
      await execAsync(`docker cp ${containerId}:${srcPath} ${destPath}`);
      return true;
    } catch (error) {
      throw new Error(`Failed to copy from container: ${error.message}`);
    }
  }

  static async getNetworkInfo(containerId) {
    try {
      const info = await this.getContainerInfo(containerId);
      return info.NetworkSettings;
    } catch (error) {
      throw new Error(`Failed to get network info: ${error.message}`);
    }
  }

  static async getPortMappings(containerId) {
    try {
      const info = await this.getContainerInfo(containerId);
      return info.NetworkSettings.Ports;
    } catch (error) {
      throw new Error(`Failed to get port mappings: ${error.message}`);
    }
  }

  static async isContainerHealthy(containerId) {
    try {
      const info = await this.getContainerInfo(containerId);
      return info.State.Health?.Status === 'healthy';
    } catch (error) {
      return false;
    }
  }

  static async getHealthCheckHistory(containerId) {
    try {
      const info = await this.getContainerInfo(containerId);
      return info.State.Health?.Log || [];
    } catch (error) {
      throw new Error(`Failed to get health check history: ${error.message}`);
    }
  }

  static async measureResponseTime(url, samples = 5) {
    const times = [];
    
    for (let i = 0; i < samples; i++) {
      const start = Date.now();
      
      try {
        const response = await fetch(url, { timeout: 10000 });
        const duration = Date.now() - start;
        
        if (response.ok) {
          times.push(duration);
        }
      } catch (error) {
        // Skip failed requests
        console.warn(`Request ${i + 1} failed:`, error.message);
      }
    }
    
    if (times.length === 0) {
      throw new Error('All requests failed');
    }
    
    return {
      min: Math.min(...times),
      max: Math.max(...times),
      avg: times.reduce((a, b) => a + b) / times.length,
      samples: times.length,
      times
    };
  }

  static async testConcurrentRequests(url, concurrency = 10, iterations = 1) {
    const results = {
      successful: 0,
      failed: 0,
      errors: [],
      responseTimes: [],
      totalTime: 0
    };
    
    const startTime = Date.now();
    
    for (let iteration = 0; iteration < iterations; iteration++) {
      const requests = Array(concurrency).fill().map(async () => {
        const requestStart = Date.now();
        
        try {
          const response = await fetch(url, { timeout: 10000 });
          const responseTime = Date.now() - requestStart;
          
          results.responseTimes.push(responseTime);
          
          if (response.ok) {
            results.successful++;
            return { success: true, responseTime, status: response.status };
          } else {
            results.failed++;
            return { success: false, responseTime, status: response.status };
          }
        } catch (error) {
          results.failed++;
          results.errors.push(error.message);
          return { success: false, error: error.message };
        }
      });
      
      await Promise.all(requests);
    }
    
    results.totalTime = Date.now() - startTime;
    results.avgResponseTime = results.responseTimes.length > 0 
      ? results.responseTimes.reduce((a, b) => a + b) / results.responseTimes.length 
      : 0;
    results.successRate = results.successful / (results.successful + results.failed);
    
    return results;
  }

  static async checkSecurityHeaders(url) {
    try {
      const response = await fetch(url);
      const headers = response.headers;
      
      const securityHeaders = {
        'x-frame-options': headers.get('x-frame-options'),
        'x-content-type-options': headers.get('x-content-type-options'),
        'x-xss-protection': headers.get('x-xss-protection'),
        'content-security-policy': headers.get('content-security-policy'),
        'strict-transport-security': headers.get('strict-transport-security'),
        'referrer-policy': headers.get('referrer-policy'),
        'permissions-policy': headers.get('permissions-policy')
      };
      
      return {
        headers: securityHeaders,
        score: this.calculateSecurityScore(securityHeaders),
        recommendations: this.getSecurityRecommendations(securityHeaders)
      };
    } catch (error) {
      throw new Error(`Failed to check security headers: ${error.message}`);
    }
  }

  static calculateSecurityScore(headers) {
    let score = 0;
    const maxScore = 100;
    
    // X-Frame-Options
    if (headers['x-frame-options']) {
      if (['DENY', 'SAMEORIGIN'].includes(headers['x-frame-options'].toUpperCase())) {
        score += 15;
      } else {
        score += 5;
      }
    }
    
    // X-Content-Type-Options
    if (headers['x-content-type-options'] === 'nosniff') {
      score += 10;
    }
    
    // X-XSS-Protection
    if (headers['x-xss-protection']) {
      if (headers['x-xss-protection'].includes('1; mode=block')) {
        score += 10;
      } else {
        score += 5;
      }
    }
    
    // Content-Security-Policy
    if (headers['content-security-policy']) {
      score += 25;
    }
    
    // Strict-Transport-Security (HTTPS only)
    if (headers['strict-transport-security']) {
      score += 20;
    }
    
    // Referrer-Policy
    if (headers['referrer-policy']) {
      score += 10;
    }
    
    // Permissions-Policy
    if (headers['permissions-policy']) {
      score += 10;
    }
    
    return Math.min(score, maxScore);
  }

  static getSecurityRecommendations(headers) {
    const recommendations = [];
    
    if (!headers['x-frame-options']) {
      recommendations.push('Add X-Frame-Options header to prevent clickjacking');
    }
    
    if (!headers['x-content-type-options']) {
      recommendations.push('Add X-Content-Type-Options: nosniff header');
    }
    
    if (!headers['x-xss-protection']) {
      recommendations.push('Add X-XSS-Protection header');
    }
    
    if (!headers['content-security-policy']) {
      recommendations.push('Add Content-Security-Policy header');
    }
    
    if (!headers['strict-transport-security']) {
      recommendations.push('Add Strict-Transport-Security header (HTTPS required)');
    }
    
    if (!headers['referrer-policy']) {
      recommendations.push('Consider adding Referrer-Policy header');
    }
    
    return recommendations;
  }

  static async checkCompression(url, acceptEncoding = 'gzip, deflate, br') {
    try {
      const response = await fetch(url, {
        headers: {
          'Accept-Encoding': acceptEncoding
        }
      });
      
      const contentEncoding = response.headers.get('content-encoding');
      const contentLength = response.headers.get('content-length');
      const transferEncoding = response.headers.get('transfer-encoding');
      
      return {
        compressed: !!contentEncoding,
        encoding: contentEncoding,
        contentLength: contentLength ? parseInt(contentLength) : null,
        transferEncoding,
        supportedEncodings: acceptEncoding
      };
    } catch (error) {
      throw new Error(`Failed to check compression: ${error.message}`);
    }
  }

  static async validateNginxConfig(containerId) {
    try {
      const { stdout, stderr } = await this.execInContainer(containerId, 'nginx -t');
      return {
        valid: stderr.includes('syntax is ok') && stderr.includes('test is successful'),
        output: stderr || stdout,
        errors: stderr.includes('error') ? stderr : null
      };
    } catch (error) {
      return {
        valid: false,
        output: error.message,
        errors: error.message
      };
    }
  }

  static async getProcessList(containerId) {
    try {
      const { stdout } = await this.execInContainer(containerId, 'ps aux');
      return stdout.split('\n').filter(line => line.trim()).map(line => {
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 11) {
          return {
            user: parts[0],
            pid: parts[1],
            cpu: parts[2],
            mem: parts[3],
            command: parts.slice(10).join(' ')
          };
        }
        return null;
      }).filter(Boolean);
    } catch (error) {
      throw new Error(`Failed to get process list: ${error.message}`);
    }
  }

  static async checkFilePermissions(containerId, filePath) {
    try {
      const { stdout } = await this.execInContainer(containerId, `ls -la ${filePath}`);
      const parts = stdout.trim().split(/\s+/);
      
      if (parts.length >= 9) {
        return {
          permissions: parts[0],
          owner: parts[2],
          group: parts[3],
          size: parts[4],
          name: parts.slice(8).join(' ')
        };
      }
      
      throw new Error('Invalid ls output format');
    } catch (error) {
      throw new Error(`Failed to check file permissions: ${error.message}`);
    }
  }

  static async measureContainerStartupTime(imageName, containerName, port) {
    const startTime = Date.now();
    
    try {
      // Start container
      const { stdout } = await execAsync(`docker run -d --name ${containerName} -p ${port}:80 ${imageName}`);
      const containerId = stdout.trim();
      
      // Wait for container to be ready
      await this.waitForContainer(port);
      
      const totalTime = Date.now() - startTime;
      
      return {
        containerId,
        startupTime: totalTime,
        success: true
      };
    } catch (error) {
      return {
        containerId: null,
        startupTime: Date.now() - startTime,
        success: false,
        error: error.message
      };
    }
  }
}

export default DockerTestUtils;