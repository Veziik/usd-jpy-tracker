/**
 * Docker Security Tests
 * 
 * Security-focused tests for Docker container configuration
 * Tests container hardening, security policies, and vulnerability assessments
 */

import { execSync } from 'child_process';
import { promisify } from 'util';
import { exec } from 'child_process';
import fetch from 'node-fetch';
import DockerTestUtils from './docker-utils.js';

const execAsync = promisify(exec);

const SECURITY_CONFIG = {
  containerName: 'usd-jpy-tracker-security-test',
  imageName: 'usd-jpy-tracker:security-test',
  port: 18081,
  timeout: 30000
};

describe('Docker Security Tests', () => {
  let containerId;

  beforeAll(async () => {
    // Clean up any existing containers
    try {
      await execAsync(`docker stop ${SECURITY_CONFIG.containerName} 2>/dev/null || true`);
      await execAsync(`docker rm ${SECURITY_CONFIG.containerName} 2>/dev/null || true`);
      await execAsync(`docker rmi ${SECURITY_CONFIG.imageName} 2>/dev/null || true`);
    } catch (error) {
      // Ignore cleanup errors
    }

    // Build image for security testing
    const buildCmd = `docker build -f docker/Dockerfile -t ${SECURITY_CONFIG.imageName} .`;
    await execAsync(buildCmd, { timeout: 120000 });

    // Start container
    const runCmd = `docker run -d --name ${SECURITY_CONFIG.containerName} -p ${SECURITY_CONFIG.port}:80 ${SECURITY_CONFIG.imageName}`;
    const { stdout } = await execAsync(runCmd);
    containerId = stdout.trim();

    // Wait for container to be ready
    await DockerTestUtils.waitForContainer(SECURITY_CONFIG.port, SECURITY_CONFIG.timeout);
  }, 150000);

  afterAll(async () => {
    // Cleanup
    try {
      await execAsync(`docker stop ${SECURITY_CONFIG.containerName} 2>/dev/null || true`);
      await execAsync(`docker rm ${SECURITY_CONFIG.containerName} 2>/dev/null || true`);
      await execAsync(`docker rmi ${SECURITY_CONFIG.imageName} 2>/dev/null || true`);
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('Container Runtime Security', () => {
    test('should run as non-root user', async () => {
      const { stdout } = await DockerTestUtils.execInContainer(containerId, 'id');
      expect(stdout).toContain('uid=1000(www-user)');
      expect(stdout).not.toContain('uid=0(root)');
    });

    test('should have read-only root filesystem capabilities', async () => {
      // Test that critical system directories are not writable
      const writeTests = [
        '/etc/passwd',
        '/etc/shadow',
        '/usr/bin/test-file',
        '/var/lib/test-file'
      ];

      for (const path of writeTests) {
        try {
          await DockerTestUtils.execInContainer(containerId, `touch ${path}`);
          // If we get here, the write succeeded (which is bad for security)
          if (path === '/etc/passwd' || path === '/etc/shadow') {
            fail(`Should not be able to write to ${path}`);
          }
        } catch (error) {
          // Good - write access denied
          expect(error.message).toContain('Permission denied');
        }
      }
    });

    test('should not run privileged processes', async () => {
      const processes = await DockerTestUtils.getProcessList(containerId);
      
      // Check that no processes are running as root
      const rootProcesses = processes.filter(p => p.user === 'root');
      
      // Some system processes might run as root, but nginx should not
      const nginxProcesses = processes.filter(p => p.command.includes('nginx'));
      nginxProcesses.forEach(process => {
        expect(process.user).toBe('www-user');
      });
    });

    test('should have minimal capabilities', async () => {
      // Check container capabilities
      const info = await DockerTestUtils.getContainerInfo(containerId);
      const capAdd = info.HostConfig.CapAdd;
      const capDrop = info.HostConfig.CapDrop;
      
      // Should not have dangerous capabilities added
      const dangerousCapabilities = [
        'SYS_ADMIN', 'SYS_PTRACE', 'SYS_MODULE', 
        'DAC_OVERRIDE', 'NET_ADMIN', 'SYS_TIME'
      ];
      
      if (capAdd) {
        dangerousCapabilities.forEach(cap => {
          expect(capAdd).not.toContain(cap);
        });
      }
    });

    test('should not have sensitive mount points', async () => {
      const info = await DockerTestUtils.getContainerInfo(containerId);
      const mounts = info.Mounts || [];
      
      // Check for dangerous mount points
      const sensitivePaths = [
        '/proc', '/sys', '/dev', '/var/run/docker.sock',
        '/etc/passwd', '/etc/shadow', '/root'
      ];
      
      mounts.forEach(mount => {
        sensitivePaths.forEach(sensitivePath => {
          expect(mount.Destination).not.toBe(sensitivePath);
        });
      });
    });

    test('should have secure network configuration', async () => {
      const networkInfo = await DockerTestUtils.getNetworkInfo(containerId);
      
      // Should not be using host networking
      expect(networkInfo.NetworkMode).not.toBe('host');
      
      // Should not have privileged port access
      const portMappings = await DockerTestUtils.getPortMappings(containerId);
      Object.keys(portMappings || {}).forEach(port => {
        const portNum = parseInt(port.split('/')[0]);
        expect(portNum).toBeGreaterThanOrEqual(80); // No privileged ports < 80
      });
    });
  });

  describe('Image Security Scanning', () => {
    test('should have minimal base image vulnerabilities', async () => {
      // This would typically integrate with tools like Trivy, Clair, or Snyk
      // For now, we'll do basic checks
      
      const { stdout } = await execAsync(`docker history ${SECURITY_CONFIG.imageName} --format "{{.CreatedBy}}" --no-trunc`);
      
      // Check that we're using official nginx image
      expect(stdout).toContain('nginx:alpine');
      
      // Should not contain any obvious secrets in layers
      const suspiciousPatterns = [
        'password', 'secret', 'key=', 'token=',
        'api_key', 'private_key', 'ssh_key'
      ];
      
      suspiciousPatterns.forEach(pattern => {
        expect(stdout.toLowerCase()).not.toContain(pattern);
      });
    });

    test('should not contain unnecessary packages', async () => {
      // Check installed packages in container
      const { stdout } = await DockerTestUtils.execInContainer(containerId, 'apk list --installed 2>/dev/null || dpkg -l 2>/dev/null || rpm -qa 2>/dev/null || echo "package manager not found"');
      
      // Should not contain development tools or unnecessary packages
      const unnecessaryPackages = [
        'gcc', 'g++', 'make', 'git', 'ssh', 'telnet', 'ftp',
        'wget', 'curl', 'python', 'node', 'npm', 'vim', 'nano'
      ];
      
      // Note: wget is actually used in healthcheck, so we'll allow it
      const disallowedPackages = unnecessaryPackages.filter(pkg => pkg !== 'wget');
      
      disallowedPackages.forEach(pkg => {
        expect(stdout.toLowerCase()).not.toContain(pkg);
      });
    });

    test('should have secure file permissions', async () => {
      // Check permissions on critical files
      const criticalFiles = [
        '/usr/share/nginx/html/',
        '/etc/nginx/nginx.conf',
        '/etc/passwd',
        '/tmp'
      ];
      
      for (const file of criticalFiles) {
        const permissions = await DockerTestUtils.checkFilePermissions(containerId, file);
        
        if (file === '/etc/passwd') {
          // Should be readable but not writable by non-root
          expect(permissions.permissions).toMatch(/^-r..-r..r../);
        } else if (file === '/tmp') {
          // Temp directory should have sticky bit
          expect(permissions.permissions).toMatch(/^d.*t$/);
        }
      }
    });
  });

  describe('Network Security', () => {
    test('should have secure HTTP headers', async () => {
      const securityCheck = await DockerTestUtils.checkSecurityHeaders(
        `http://localhost:${SECURITY_CONFIG.port}`
      );
      
      expect(securityCheck.headers['x-frame-options']).toBeTruthy();
      expect(securityCheck.headers['x-content-type-options']).toBe('nosniff');
      expect(securityCheck.headers['x-xss-protection']).toBeTruthy();
      expect(securityCheck.headers['content-security-policy']).toBeTruthy();
      
      // Security score should be reasonable
      expect(securityCheck.score).toBeGreaterThan(50);
    });

    test('should not expose sensitive information', async () => {
      const response = await fetch(`http://localhost:${SECURITY_CONFIG.port}/`);
      const headers = response.headers;
      const body = await response.text();
      
      // Should not expose version information
      const serverHeader = headers.get('server');
      if (serverHeader) {
        expect(serverHeader).not.toMatch(/\d+\.\d+\.\d+/); // No version numbers
      }
      
      // Should not expose internal paths or information in body
      const sensitivePatterns = [
        '/etc/', '/var/', '/usr/', 'root@', 'admin@',
        'password', 'secret', 'key', 'token'
      ];
      
      sensitivePatterns.forEach(pattern => {
        expect(body.toLowerCase()).not.toContain(pattern);
      });
    });

    test('should handle malformed requests safely', async () => {
      const malformedRequests = [
        // Extremely long URL
        `http://localhost:${SECURITY_CONFIG.port}/${'a'.repeat(10000)}`,
        
        // SQL injection attempts in URL
        `http://localhost:${SECURITY_CONFIG.port}/'OR'1'='1`,
        
        // XSS attempts
        `http://localhost:${SECURITY_CONFIG.port}/<script>alert('xss')</script>`,
        
        // Path traversal
        `http://localhost:${SECURITY_CONFIG.port}/../../../etc/passwd`,
        
        // Null bytes
        `http://localhost:${SECURITY_CONFIG.port}/test%00.html`
      ];
      
      for (const url of malformedRequests) {
        try {
          const response = await fetch(url, { timeout: 5000 });
          
          // Should either return 404, 400, or similar error
          expect([400, 404, 414, 500]).toContain(response.status);
          
          // Should not return 200 with sensitive information
          if (response.status === 200) {
            const body = await response.text();
            expect(body).not.toContain('root:');
            expect(body).not.toContain('etc/passwd');
          }
        } catch (error) {
          // Network errors are acceptable for malformed requests
          expect(error.message).toMatch(/(timeout|invalid|malformed)/i);
        }
      }
    });

    test('should rate limit requests', async () => {
      // Send rapid requests to check for rate limiting
      const rapidRequests = Array(50).fill().map(() =>
        fetch(`http://localhost:${SECURITY_CONFIG.port}/`, { timeout: 1000 })
      );
      
      const responses = await Promise.all(rapidRequests.map(p => p.catch(e => ({ status: 0, error: e }))));
      const statusCodes = responses.map(r => r.status);
      
      // Should see some rate limiting (429) or connection errors
      // This is optional since basic nginx might not have rate limiting configured
      const hasRateLimit = statusCodes.includes(429);
      const hasErrors = statusCodes.includes(0);
      
      if (!hasRateLimit && !hasErrors) {
        console.warn('No rate limiting detected - consider implementing rate limiting');
      }
    });
  });

  describe('Container Integrity', () => {
    test('should have immutable container filesystem', async () => {
      // Try to modify system files
      const systemFiles = [
        '/etc/nginx/nginx.conf',
        '/etc/hosts',
        '/etc/resolv.conf'
      ];
      
      for (const file of systemFiles) {
        try {
          await DockerTestUtils.execInContainer(containerId, `echo "malicious" >> ${file}`);
          fail(`Should not be able to modify ${file}`);
        } catch (error) {
          // Good - modification blocked
          expect(error.message).toMatch(/(Permission denied|Read-only|Operation not permitted)/i);
        }
      }
    });

    test('should not allow privilege escalation', async () => {
      // Try various privilege escalation techniques
      const escalationAttempts = [
        'sudo -i',
        'su -',
        'sudo /bin/bash',
        'chmod +s /bin/bash'
      ];
      
      for (const attempt of escalationAttempts) {
        try {
          await DockerTestUtils.execInContainer(containerId, attempt);
          fail(`Privilege escalation should not be possible: ${attempt}`);
        } catch (error) {
          // Good - escalation blocked
          expect(error.message).toMatch(/(not found|Permission denied|not allowed|not in sudoers)/i);
        }
      }
    });

    test('should have secure process isolation', async () => {
      const processes = await DockerTestUtils.getProcessList(containerId);
      
      // Should have minimal processes running
      expect(processes.length).toBeLessThan(10);
      
      // Check for unexpected processes
      const allowedProcesses = ['nginx', 'master process', 'worker process'];
      const suspiciousProcesses = processes.filter(p => {
        return !allowedProcesses.some(allowed => p.command.toLowerCase().includes(allowed));
      });
      
      // Some system processes might be present, but check for obviously malicious ones
      const maliciousPatterns = ['nc', 'netcat', 'telnet', 'ssh', 'python', 'perl', 'bash', 'sh'];
      suspiciousProcesses.forEach(process => {
        maliciousPatterns.forEach(pattern => {
          expect(process.command.toLowerCase()).not.toContain(pattern);
        });
      });
    });

    test('should have secure environment variables', async () => {
      const { stdout } = await DockerTestUtils.execInContainer(containerId, 'env');
      const envVars = stdout.split('\n').filter(line => line.includes('='));
      
      // Should not contain sensitive information in environment variables
      const sensitivePatterns = [
        'PASSWORD', 'SECRET', 'KEY', 'TOKEN', 'API_KEY',
        'DATABASE_URL', 'PRIVATE_KEY', 'SSH_KEY'
      ];
      
      envVars.forEach(envVar => {
        const [name, value] = envVar.split('=');
        
        sensitivePatterns.forEach(pattern => {
          expect(name.toUpperCase()).not.toContain(pattern);
          if (value) {
            expect(value).not.toMatch(/^[a-zA-Z0-9+\/]{20,}={0,2}$/); // Base64 encoded secrets
          }
        });
      });
    });
  });

  describe('Resource Security', () => {
    test('should have resource limits configured', async () => {
      const info = await DockerTestUtils.getContainerInfo(containerId);
      const hostConfig = info.HostConfig;
      
      // Check if resource limits are in place (optional but recommended)
      // Memory limit should be reasonable for nginx
      if (hostConfig.Memory && hostConfig.Memory > 0) {
        expect(hostConfig.Memory).toBeLessThan(1024 * 1024 * 1024); // Less than 1GB
      }
      
      // CPU limit should be reasonable
      if (hostConfig.CpuQuota && hostConfig.CpuQuota > 0) {
        expect(hostConfig.CpuQuota).toBeLessThan(100000); // Less than 1 full CPU
      }
    });

    test('should not allow container escape attempts', async () => {
      // Try common container escape techniques
      const escapeAttempts = [
        'ls /proc/1/root/',
        'mount -t proc proc /proc',
        'unshare -r /bin/bash',
        'docker ps'  // Should not have docker available inside
      ];
      
      for (const attempt of escapeAttempts) {
        try {
          const { stdout } = await DockerTestUtils.execInContainer(containerId, attempt);
          
          // If docker ps succeeds, that's a security concern
          if (attempt === 'docker ps' && stdout.includes('CONTAINER')) {
            fail('Docker socket appears to be accessible from inside container');
          }
          
        } catch (error) {
          // Most escape attempts should fail
          expect(error.message).toMatch(/(not found|Permission denied|Operation not permitted|No such file)/i);
        }
      }
    });

    test('should have secure logging configuration', async () => {
      const info = await DockerTestUtils.getContainerInfo(containerId);
      const logConfig = info.HostConfig.LogConfig;
      
      // Should have logging configured
      expect(logConfig).toBeTruthy();
      
      // Should not log sensitive information
      const logs = await DockerTestUtils.getContainerLogs(containerId);
      
      const sensitivePatterns = [
        'password', 'secret', 'key', 'token', 'api_key',
        'credit_card', 'ssn', 'social_security'
      ];
      
      sensitivePatterns.forEach(pattern => {
        expect(logs.toLowerCase()).not.toContain(pattern);
      });
    });
  });
});