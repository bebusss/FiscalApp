/**
 * ApiClient - Factory Pattern Implementation
 * 
 * This module implements an API client using the Factory pattern.
 * In real applications, this would handle:
 * - Different API endpoints
 * - Authentication tokens
 * - Request/response interceptors
 * - Error handling
 * - Retry logic
 * - Caching
 */

class ApiClient {
  constructor(baseURL, options = {}) {
    this.baseURL = baseURL;
    this.defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      timeout: options.timeout || 10000,
      retries: options.retries || 3,
      retryDelay: options.retryDelay || 1000
    };
    
    // Request/response interceptors
    this.requestInterceptors = [];
    this.responseInterceptors = [];
    
    // Cache for GET requests
    this.cache = new Map();
    this.cacheTimeout = options.cacheTimeout || 300000; // 5 minutes
  }

  /**
   * Add request interceptor
   * This is a common pattern in real API clients
   * @param {Function} interceptor - Function to modify requests
   */
  addRequestInterceptor(interceptor) {
    this.requestInterceptors.push(interceptor);
  }

  /**
   * Add response interceptor
   * @param {Function} interceptor - Function to modify responses
   */
  addResponseInterceptor(interceptor) {
    this.responseInterceptors.push(interceptor);
  }

  /**
   * Apply request interceptors
   * @param {Object} config - Request configuration
   * @returns {Object} - Modified configuration
   */
  #applyRequestInterceptors(config) {
    return this.requestInterceptors.reduce((acc, interceptor) => {
      return interceptor(acc);
    }, config);
  }

  /**
   * Apply response interceptors
   * @param {Object} response - Response object
   * @returns {Object} - Modified response
   */
  #applyResponseInterceptors(response) {
    return this.responseInterceptors.reduce((acc, interceptor) => {
      return interceptor(acc);
    }, response);
  }

  /**
   * Factory method to create different types of requests
   * This is the core of the Factory pattern
   * @param {string} method - HTTP method
   * @param {string} endpoint - API endpoint
   * @param {Object} options - Request options
   * @returns {Promise} - Request promise
   */
  #createRequest(method, endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      method: method.toUpperCase(),
      url,
      ...this.defaultOptions,
      ...options
    };

    // Apply request interceptors
    const finalConfig = this.#applyRequestInterceptors(config);

    return this.#executeRequest(finalConfig);
  }

  /**
   * Execute the actual HTTP request with retry logic
   * @param {Object} config - Request configuration
   * @returns {Promise} - Request promise
   */
  async #executeRequest(config) {
    let lastError;
    
    for (let attempt = 0; attempt <= config.retries; attempt++) {
      try {
        const response = await this.#makeRequest(config);
        return this.#applyResponseInterceptors(response);
      } catch (error) {
        lastError = error;
        
        // Don't retry on certain errors
        if (this.#shouldNotRetry(error)) {
          throw error;
        }
        
        // Wait before retry
        if (attempt < config.retries) {
          await this.#delay(config.retryDelay * Math.pow(2, attempt));
        }
      }
    }
    
    throw lastError;
  }

  /**
   * Make the actual HTTP request
   * @param {Object} config - Request configuration
   * @returns {Promise} - Request promise
   */
  async #makeRequest(config) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeout);

    try {
      const response = await fetch(config.url, {
        method: config.method,
        headers: config.headers,
        body: config.body ? JSON.stringify(config.body) : undefined,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new ApiError(
          `HTTP ${response.status}: ${response.statusText}`,
          response.status,
          response
        );
      }

      const data = await response.json();
      
      return {
        data,
        status: response.status,
        statusText: response.statusText,
        headers: response.headers
      };
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        throw new ApiError('Request timeout', 408);
      }
      
      throw error;
    }
  }

  /**
   * Check if request should not be retried
   * @param {Error} error - Error object
   * @returns {boolean} - Whether to skip retry
   */
  #shouldNotRetry(error) {
    if (error instanceof ApiError) {
      // Don't retry client errors (4xx) except 408, 429
      return error.status >= 400 && error.status < 500 && 
             error.status !== 408 && error.status !== 429;
    }
    return false;
  }

  /**
   * Delay utility for retry logic
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise} - Delay promise
   */
  #delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Check if response should be cached
   * @param {string} method - HTTP method
   * @param {string} url - Request URL
   * @returns {boolean} - Whether to cache
   */
  #shouldCache(method, url) {
    return method.toUpperCase() === 'GET' && 
           !url.includes('auth') && 
           !url.includes('logout');
  }

  /**
   * Get cached response
   * @param {string} url - Request URL
   * @returns {Object|null} - Cached response or null
   */
  #getCachedResponse(url) {
    const cached = this.cache.get(url);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }
    return null;
  }

  /**
   * Cache response
   * @param {string} url - Request URL
   * @param {Object} data - Response data
   */
  #cacheResponse(url, data) {
    this.cache.set(url, {
      data,
      timestamp: Date.now()
    });
  }

  // Factory methods for different HTTP methods
  // These are the "products" created by the Factory pattern

  /**
   * GET request factory
   * @param {string} endpoint - API endpoint
   * @param {Object} options - Request options
   * @returns {Promise} - Request promise
   */
  get(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    
    // Check cache first
    if (this.#shouldCache('GET', url)) {
      const cached = this.#getCachedResponse(url);
      if (cached) {
        return Promise.resolve(cached);
      }
    }

    return this.#createRequest('GET', endpoint, options).then(response => {
      // Cache successful GET requests
      if (this.#shouldCache('GET', url)) {
        this.#cacheResponse(url, response);
      }
      return response;
    });
  }

  /**
   * POST request factory
   * @param {string} endpoint - API endpoint
   * @param {Object} data - Request data
   * @param {Object} options - Request options
   * @returns {Promise} - Request promise
   */
  post(endpoint, data, options = {}) {
    return this.#createRequest('POST', endpoint, {
      ...options,
      body: data
    });
  }

  /**
   * PUT request factory
   * @param {string} endpoint - API endpoint
   * @param {Object} data - Request data
   * @param {Object} options - Request options
   * @returns {Promise} - Request promise
   */
  put(endpoint, data, options = {}) {
    return this.#createRequest('PUT', endpoint, {
      ...options,
      body: data
    });
  }

  /**
   * PATCH request factory
   * @param {string} endpoint - API endpoint
   * @param {Object} data - Request data
   * @param {Object} options - Request options
   * @returns {Promise} - Request promise
   */
  patch(endpoint, data, options = {}) {
    return this.#createRequest('PATCH', endpoint, {
      ...options,
      body: data
    });
  }

  /**
   * DELETE request factory
   * @param {string} endpoint - API endpoint
   * @param {Object} options - Request options
   * @returns {Promise} - Request promise
   */
  delete(endpoint, options = {}) {
    return this.#createRequest('DELETE', endpoint, options);
  }

  /**
   * Clear cache
   * Useful for logout or when data might be stale
   */
  clearCache() {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   * @returns {Object} - Cache statistics
   */
  getCacheStats() {
    return {
      size: this.cache.size,
      entries: Array.from(this.cache.keys())
    };
  }
}

/**
 * Custom API Error class
 * This is a common pattern in real applications
 */
class ApiError extends Error {
  constructor(message, status, response = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.response = response;
  }
}

// Export for use in other modules
window.ApiClient = ApiClient;
window.ApiError = ApiError;



