# Multi-stage build for minimal image size
FROM nginx:alpine

# Security: Run as non-root user
RUN adduser -D -H -u 1000 -s /sbin/nologin www-user

# Copy static files
COPY src/ /usr/share/nginx/html/

# nginx configuration with security headers
COPY docker/nginx.conf /etc/nginx/nginx.conf

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:80 || exit 1

# Switch to non-root user
USER www-user

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]