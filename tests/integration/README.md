# Docker Integration Tests

This directory contains comprehensive integration tests for the Docker container setup of the USD/JPY Tracker application.

## Test Files

### `docker.test.js`
Main Docker integration test suite covering:
- Container build and startup verification
- nginx configuration and static file serving
- Security headers and configuration
- Health checks and monitoring
- Performance optimizations
- File system permissions and accessibility
- Resource usage validation
- Docker Compose integration

### `docker-security.test.js`
Security-focused tests covering:
- Container runtime security (non-root user, capabilities)
- Image security scanning (vulnerability checks)
- Network security (headers, malformed requests)
- Container integrity (filesystem immutability)
- Resource security (limits, escape prevention)

### `docker-utils.js`
Utility functions and helper classes for Docker testing:
- Container lifecycle management
- Health check utilities
- Performance measurement tools
- Security validation helpers
- Network testing utilities

### `docker-test-runner.js`
Standalone test runner script with:
- Automated container setup and teardown
- Port conflict resolution
- Verbose logging options
- Container preservation for debugging
- Build optimization options

## Running Tests

### Quick Start
```bash
# Run all Docker tests
npm run test:docker

# Run with verbose output
npm run test:docker:verbose

# Keep container running for debugging
npm run test:docker:keep

# Skip image build (use existing image)
npm run test:docker:skip-build
```

### Direct Jest Execution
```bash
# Run Docker integration tests only
npm run test:integration -- --testMatch="**/docker*.test.js"

# Run with coverage
npm run test:integration -- --testMatch="**/docker*.test.js" --coverage
```

### Manual Test Runner
```bash
# Basic run
node tests/integration/docker-test-runner.js

# With options
node tests/integration/docker-test-runner.js --verbose --keep-container
```

## Test Configuration

### Environment Variables
- `DOCKER_TEST_CONTAINER_NAME`: Override container name (default: usd-jpy-tracker-test)
- `DOCKER_TEST_IMAGE_NAME`: Override image name (default: usd-jpy-tracker:test)
- `DOCKER_TEST_PORT`: Override test port (default: 18080)

### Test Ports
- Main integration tests: Port 18080
- Security tests: Port 18081
- Performance tests: Ports 19080-19082

## Test Categories

### 1. Container Build Process
- ✅ Successful image build
- ✅ Base image verification (nginx:alpine)
- ✅ Build layer validation
- ✅ Image size optimization check

### 2. Container Startup and Health
- ✅ Container startup verification
- ✅ Health check validation
- ✅ Port accessibility
- ✅ Process status monitoring
- ✅ Restart policy verification

### 3. nginx Configuration
- ✅ Static file serving (HTML, CSS, JS)
- ✅ MIME type handling
- ✅ 404 error handling
- ✅ Directory index handling
- ✅ Configuration syntax validation

### 4. Security Configuration
- ✅ Security headers (X-Frame-Options, CSP, etc.)
- ✅ Non-root user execution
- ✅ File permissions validation
- ✅ Sensitive information exposure checks
- ✅ nginx security configuration

### 5. Performance Optimizations
- ✅ Gzip compression testing
- ✅ Static asset caching
- ✅ Worker process configuration
- ✅ Connection handling optimization

### 6. Health Check Implementation
- ✅ Health endpoint accessibility
- ✅ Health check configuration
- ✅ Status reporting accuracy
- ✅ Interval and timeout validation

### 7. File System and Permissions
- ✅ Static file accessibility
- ✅ File permission verification
- ✅ Write access restrictions
- ✅ Process ownership validation

### 8. Resource Usage
- ✅ Memory usage monitoring
- ✅ CPU usage validation
- ✅ Concurrent request handling
- ✅ Resource limit compliance

### 9. Security Testing
- ✅ Runtime security (non-root, capabilities)
- ✅ Image vulnerability scanning
- ✅ Network security validation
- ✅ Container integrity checks
- ✅ Privilege escalation prevention

### 10. Performance Testing
- ✅ Load testing under concurrent requests
- ✅ Response time consistency
- ✅ Container startup performance
- ✅ Resource efficiency validation

## Test Data and Fixtures

### Expected Security Headers
```javascript
{
  'x-frame-options': 'SAMEORIGIN',
  'x-content-type-options': 'nosniff',
  'x-xss-protection': '1; mode=block',
  'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';"
}
```

### Performance Benchmarks
- Container startup: < 10 seconds
- Response time average: < 50ms
- Memory usage: < 100MB
- CPU usage (idle): < 10%
- Concurrent requests: 50+ requests handled successfully

### Security Requirements
- Non-root user: www-user (UID 1000)
- No write access to system files
- No privileged capabilities
- Security headers present
- No sensitive information exposure

## Troubleshooting

### Common Issues

#### Port Already in Use
```bash
# Find and kill process using port
lsof -i :18080
kill -9 <PID>

# Or use different port
DOCKER_TEST_PORT=18090 npm run test:docker
```

#### Docker Build Failures
```bash
# Clean Docker cache
docker system prune -f

# Rebuild without cache
docker build --no-cache -f docker/Dockerfile -t usd-jpy-tracker:test .
```

#### Container Startup Timeout
```bash
# Check container logs
docker logs usd-jpy-tracker-test

# Check nginx configuration
docker exec usd-jpy-tracker-test nginx -t
```

#### Permission Denied Errors
```bash
# Ensure Docker daemon is running
sudo systemctl status docker

# Add user to docker group
sudo usermod -aG docker $USER
newgrp docker
```

### Debug Mode

#### Keep Container Running
```bash
npm run test:docker:keep
# Container will remain running at http://localhost:18080
# Stop with: docker stop usd-jpy-tracker-test
```

#### Verbose Output
```bash
npm run test:docker:verbose
# Shows detailed build output and test information
```

#### Manual Container Inspection
```bash
# Start container manually
docker run -d --name debug-container -p 18080:80 usd-jpy-tracker:test

# Inspect container
docker exec -it debug-container /bin/sh

# Check processes
docker exec debug-container ps aux

# Check nginx config
docker exec debug-container cat /etc/nginx/nginx.conf

# Check logs
docker logs debug-container
```

## CI/CD Integration

### GitHub Actions
The Docker tests are integrated into CI/CD pipeline via `.github/workflows/docker-tests.yml`:

- Runs on push/PR to main/develop branches
- Tests multiple Node.js versions
- Includes security scanning with Anchore
- Performance and load testing
- Resource usage validation
- Automated cleanup

### Test Artifacts
- Test results and coverage reports
- Container logs and performance metrics
- Security scan results
- Build performance data

## Coverage Requirements

All Docker integration tests must maintain:
- **100% test coverage** for Docker-related functionality
- **Security compliance** with OWASP container security guidelines
- **Performance benchmarks** meeting defined SLAs
- **Integration validation** with docker-compose configuration

## Contributing

### Adding New Tests
1. Follow existing test structure and naming conventions
2. Include both positive and negative test cases
3. Add appropriate cleanup in `afterAll` hooks
4. Update this README with new test descriptions
5. Ensure tests are idempotent and can run in parallel

### Test Guidelines
- Use descriptive test names explaining what is being tested
- Include timeout handling for long-running operations
- Validate both success cases and error conditions
- Clean up resources properly to avoid conflicts
- Document any external dependencies or requirements

## Related Documentation
- [Docker Configuration](../../docker/README.md)
- [nginx Configuration](../../docker/nginx.conf)
- [Main Test Suite](../README.md)
- [Security Guidelines](../../docs/security.md)