# ============================================================================
# FiscalPOP Web Application - Dockerfile
# 
# This Dockerfile demonstrates:
# - Multi-stage builds for optimization
# - Node.js application containerization
# - Static file serving
# - Production-ready configuration
# ============================================================================

# ============================================================================
# STAGE 1: Base Image
# ============================================================================
FROM node:18-alpine AS base

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apk add --no-cache \
    dumb-init \
    && addgroup -g 1001 -S nodejs \
    && adduser -S nextjs -u 1001

# ============================================================================
# STAGE 2: Dependencies
# ============================================================================
FROM base AS deps

# Copy package files
COPY package*.json ./

# Install production dependencies only
RUN npm install --omit=dev && npm cache clean --force

# ============================================================================
# STAGE 3: Development Dependencies
# ============================================================================
FROM base AS dev-deps

# Copy package files
COPY package*.json ./

# Install all dependencies (including dev dependencies)
RUN npm install && npm cache clean --force

# ============================================================================
# STAGE 4: Build Stage
# ============================================================================
FROM dev-deps AS builder

# Copy source code
COPY . .

# Build CSS from SASS (if needed)
# RUN npm run build:css

# ============================================================================
# STAGE 5: Production Image
# ============================================================================
FROM base AS production

# Copy production dependencies
COPY --from=deps /app/node_modules ./node_modules

# Copy application files
COPY --from=builder /app/server.js ./
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/public ./public

# Create non-root user
USER nextjs

# Expose port
EXPOSE 3000

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000
ENV FRONTEND_URL=http://localhost:3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000/api/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the application
CMD ["node", "server.js"]

# ============================================================================
# STAGE 6: Development Image
# ============================================================================
FROM dev-deps AS development

# Copy source code
COPY . .

# Create non-root user
USER nextjs

# Expose port
EXPOSE 3000

# Set environment variables
ENV NODE_ENV=development
ENV PORT=3000

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the application in development mode
CMD ["npm", "run", "dev"]

# ============================================================================
# DOCKER BEST PRACTICES IMPLEMENTED:
# ============================================================================
# 1. Multi-stage builds to reduce final image size
# 2. Use Alpine Linux for smaller base images
# 3. Non-root user for security
# 4. Health checks for container monitoring
# 5. Proper signal handling with dumb-init
# 6. Layer caching optimization
# 7. Separate development and production images
# 8. Clean npm cache to reduce image size
# 9. Use .dockerignore to exclude unnecessary files
# 10. Environment-specific configurations