#!/usr/bin/env node

/**
 * Docker Test Runner
 * 
 * Utility script to run Docker integration tests with proper setup and teardown
 * Handles container lifecycle management and port conflicts
 */

import { spawn, exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { fileURLToPath } from 'url';

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../..');

// Configuration
const DOCKER_CONFIG = {
  testContainerName: 'usd-jpy-tracker-test',
  testImageName: 'usd-jpy-tracker:test',
  testPort: 18080,
  cleanup: true,
  verbose: process.argv.includes('--verbose'),
  skipBuild: process.argv.includes('--skip-build'),
  keepContainer: process.argv.includes('--keep-container')
};

class DockerTestRunner {
  constructor(config = DOCKER_CONFIG) {
    this.config = config;
    this.containerId = null;
  }

  async run() {
    try {
      console.log('🐳 Starting Docker integration tests...\n');

      // Pre-test cleanup
      await this.cleanup();

      // Check Docker availability
      await this.checkDockerAvailability();

      // Check port availability
      await this.checkPortAvailability();

      // Build image if needed
      if (!this.config.skipBuild) {
        await this.buildImage();
      }

      // Run tests
      await this.runTests();

      console.log('\n✅ All Docker integration tests completed successfully!');

    } catch (error) {
      console.error('\n❌ Docker integration tests failed:', error.message);
      
      if (this.config.verbose) {
        console.error('\nDetailed error:', error);
      }

      process.exit(1);
    } finally {
      // Cleanup unless requested to keep container
      if (this.config.cleanup && !this.config.keepContainer) {
        await this.cleanup();
      } else if (this.config.keepContainer) {
        console.log(`\n🔧 Container kept running: ${this.config.testContainerName}`);
        console.log(`   Access at: http://localhost:${this.config.testPort}`);
        console.log(`   Stop with: docker stop ${this.config.testContainerName}`);
      }
    }
  }

  async checkDockerAvailability() {
    try {
      await execAsync('docker --version');
      if (this.config.verbose) {
        console.log('✓ Docker is available');
      }
    } catch (error) {
      throw new Error('Docker is not available. Please install Docker and ensure it\'s running.');
    }
  }

  async checkPortAvailability() {
    try {
      // Check if port is already in use
      const { stdout } = await execAsync(`lsof -i :${this.config.testPort} || echo "PORT_FREE"`);
      
      if (!stdout.includes('PORT_FREE')) {
        throw new Error(`Port ${this.config.testPort} is already in use. Please stop the service using this port or choose a different port.`);
      }
      
      if (this.config.verbose) {
        console.log(`✓ Port ${this.config.testPort} is available`);
      }
    } catch (error) {
      if (error.message.includes('PORT_FREE')) {
        // Port is free, that's what we want
        return;
      }
      console.warn(`Warning: Could not check port availability: ${error.message}`);
    }
  }

  async buildImage() {
    console.log('🔨 Building Docker image...');
    
    const startTime = Date.now();
    
    try {
      const buildCmd = `cd ${PROJECT_ROOT} && docker build -f docker/Dockerfile -t ${this.config.testImageName} .`;
      
      if (this.config.verbose) {
        console.log(`Running: ${buildCmd}`);
      }

      const { stdout, stderr } = await execAsync(buildCmd, { 
        timeout: 120000,
        maxBuffer: 1024 * 1024 * 10 // 10MB buffer for build output
      });

      const buildTime = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(`✓ Image built successfully in ${buildTime}s`);

      if (this.config.verbose && stdout) {
        console.log('Build output:', stdout);
      }

      if (stderr && !stderr.includes('Successfully')) {
        console.warn('Build warnings:', stderr);
      }

    } catch (error) {
      throw new Error(`Failed to build Docker image: ${error.message}`);
    }
  }

  async runTests() {
    console.log('🧪 Running Docker integration tests...\n');

    try {
      // Set environment variables for the test
      process.env.DOCKER_TEST_CONTAINER_NAME = this.config.testContainerName;
      process.env.DOCKER_TEST_IMAGE_NAME = this.config.testImageName;
      process.env.DOCKER_TEST_PORT = this.config.testPort.toString();

      // Run Jest with specific test file
      const jestCmd = `npx jest tests/integration/docker.test.js --verbose --detectOpenHandles --forceExit`;
      
      if (this.config.verbose) {
        console.log(`Running: ${jestCmd}`);
      }

      const { stdout, stderr } = await execAsync(jestCmd, {
        cwd: PROJECT_ROOT,
        timeout: 180000, // 3 minutes timeout for all tests
        maxBuffer: 1024 * 1024 * 5 // 5MB buffer
      });

      console.log(stdout);
      
      if (stderr && !stderr.includes('console.log')) {
        console.warn('Test warnings:', stderr);
      }

    } catch (error) {
      if (error.stdout) {
        console.log(error.stdout);
      }
      if (error.stderr) {
        console.error(error.stderr);
      }
      
      throw new Error(`Tests failed: ${error.message}`);
    }
  }

  async cleanup() {
    if (this.config.verbose) {
      console.log('🧹 Cleaning up test containers and images...');
    }

    try {
      // Stop and remove test containers
      await execAsync(`docker stop ${this.config.testContainerName} 2>/dev/null || true`);
      await execAsync(`docker rm ${this.config.testContainerName} 2>/dev/null || true`);
      
      // Remove test images unless we're keeping them
      if (this.config.cleanup) {
        await execAsync(`docker rmi ${this.config.testImageName} 2>/dev/null || true`);
      }

      // Clean up any dangling images
      await execAsync(`docker image prune -f 2>/dev/null || true`);

    } catch (error) {
      if (this.config.verbose) {
        console.warn('Cleanup warning (non-fatal):', error.message);
      }
    }
  }

  async getContainerLogs() {
    if (!this.containerId) return '';

    try {
      const { stdout } = await execAsync(`docker logs ${this.containerId}`);
      return stdout;
    } catch (error) {
      return `Failed to get logs: ${error.message}`;
    }
  }

  async getContainerStats() {
    if (!this.containerId) return null;

    try {
      const { stdout } = await execAsync(`docker stats ${this.containerId} --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}\t{{.BlockIO}}"`);
      return stdout.trim();
    } catch (error) {
      return `Failed to get stats: ${error.message}`;
    }
  }
}

// Help text
function showHelp() {
  console.log(`
Docker Integration Test Runner

Usage: node docker-test-runner.js [options]

Options:
  --verbose           Show detailed output
  --skip-build        Skip Docker image build step
  --keep-container    Keep test container running after tests
  --help              Show this help message

Examples:
  node docker-test-runner.js
  node docker-test-runner.js --verbose
  node docker-test-runner.js --skip-build --keep-container
`);
}

// Main execution
if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv.includes('--help')) {
    showHelp();
    process.exit(0);
  }

  const runner = new DockerTestRunner();
  runner.run();
}

export default DockerTestRunner;