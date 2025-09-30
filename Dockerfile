# Multi-stage build for Node.js backend
# Stage 1: Dependencies
FROM node:18-alpine AS dependencies

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Set working directory
WORKDIR /app

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodeuser -u 1001

# Copy package files first for better caching
COPY package*.json ./

# Install all dependencies (including dev dependencies for build)
RUN npm ci --include=dev && npm cache clean --force

# Stage 2: Build
FROM dependencies AS build

# Copy source code
COPY . .

# Run any build steps if needed (linting, compilation, etc.)
RUN npm run lint --if-present || true
RUN npm run build --if-present || true

# Install production dependencies only
RUN npm ci --only=production && npm cache clean --force

# Stage 3: Production
FROM node:18-alpine AS production

# Install dumb-init and curl for health checks
RUN apk add --no-cache dumb-init curl

# Set working directory
WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodeuser -u 1001

# Copy production dependencies and built application
COPY --from=build --chown=nodeuser:nodejs /app/node_modules ./node_modules
COPY --from=build --chown=nodeuser:nodejs /app/package*.json ./
COPY --from=build --chown=nodeuser:nodejs /app/app.js ./
COPY --from=build --chown=nodeuser:nodejs /app/config ./config
COPY --from=build --chown=nodeuser:nodejs /app/controllers ./controllers
COPY --from=build --chown=nodeuser:nodejs /app/middleware ./middleware
COPY --from=build --chown=nodeuser:nodejs /app/routes ./routes
COPY --from=build --chown=nodeuser:nodejs /app/services ./services
COPY --from=build --chown=nodeuser:nodejs /app/utils ./utils
COPY --from=build --chown=nodeuser:nodejs /app/healthcheck.js ./

# Create logs directory with proper permissions
RUN mkdir -p /app/logs && chown -R nodeuser:nodejs /app/logs

# Switch to non-root user
USER nodeuser

# Expose port
EXPOSE 3000

# Add labels for better container management
LABEL maintainer="User Onboarding Team"
LABEL version="1.0.0"
LABEL description="User Onboarding Approval System Backend API"

# Health check with better error handling
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD node healthcheck.js || exit 1

# Use dumb-init for proper signal handling
ENTRYPOINT ["dumb-init", "--"]

# Start application
CMD ["node", "app.js"]