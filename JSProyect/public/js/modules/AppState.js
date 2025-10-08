/**
 * AppState - Singleton Pattern Implementation
 * 
 * This module implements application state management using the Singleton pattern.
 * In real applications, this would handle:
 * - User authentication state
 * - Application preferences
 * - Cache management
 * - Event broadcasting
 * - State persistence
 */

class AppState {
  constructor() {
    // Ensure only one instance exists (Singleton pattern)
    if (AppState.instance) {
      return AppState.instance;
    }

    // Private properties
    this.#state = {
      // User state
      user: null,
      isAuthenticated: false,
      
      // UI state
      isLoading: false,
      isMenuOpen: false,
      currentPage: 'home',
      
      // Application state
      notifications: [],
      errors: [],
      preferences: {
        theme: 'light',
        language: 'es',
        notifications: true
      },
      
      // Cache
      cache: new Map(),
      
      // Analytics
      analytics: {
        pageViews: 0,
        userActions: [],
        sessionStart: Date.now()
      }
    };

    // Event listeners for state changes
    this.#listeners = new Map();
    
    // Persistence key
    this.#storageKey = 'fiscalpop_app_state';
    
    // Load persisted state
    this.#loadPersistedState();
    
    // Set instance
    AppState.instance = this;
  }

  // Private properties
  #state;
  #listeners;
  #storageKey;

  /**
   * Get current state
   * @param {string} path - Dot notation path to specific state
   * @returns {*} - State value
   */
  getState(path = null) {
    if (!path) {
      return { ...this.#state };
    }
    
    return this.#getNestedValue(this.#state, path);
  }

  /**
   * Set state value
   * @param {string} path - Dot notation path to specific state
   * @param {*} value - Value to set
   * @param {boolean} persist - Whether to persist to localStorage
   */
  setState(path, value, persist = false) {
    const oldValue = this.#getNestedValue(this.#state, path);
    
    // Update state
    this.#setNestedValue(this.#state, path, value);
    
    // Persist if requested
    if (persist) {
      this.#persistState();
    }
    
    // Notify listeners
    this.#notifyListeners(path, value, oldValue);
  }

  /**
   * Subscribe to state changes
   * @param {string} path - State path to watch
   * @param {Function} callback - Callback function
   * @returns {Function} - Unsubscribe function
   */
  subscribe(path, callback) {
    if (!this.#listeners.has(path)) {
      this.#listeners.set(path, []);
    }
    
    this.#listeners.get(path).push(callback);
    
    // Return unsubscribe function
    return () => {
      const listeners = this.#listeners.get(path);
      if (listeners) {
        const index = listeners.indexOf(callback);
        if (index > -1) {
          listeners.splice(index, 1);
        }
      }
    };
  }

  /**
   * Notify listeners of state changes
   * @param {string} path - Changed path
   * @param {*} newValue - New value
   * @param {*} oldValue - Old value
   */
  #notifyListeners(path, newValue, oldValue) {
    const listeners = this.#listeners.get(path);
    if (listeners) {
      listeners.forEach(callback => {
        try {
          callback(newValue, oldValue, path);
        } catch (error) {
          console.error('Error in state listener:', error);
        }
      });
    }
  }

  /**
   * Get nested value from object using dot notation
   * @param {Object} obj - Object to search
   * @param {string} path - Dot notation path
   * @returns {*} - Value at path
   */
  #getNestedValue(obj, path) {
    return path.split('.').reduce((current, key) => {
      return current && current[key] !== undefined ? current[key] : undefined;
    }, obj);
  }

  /**
   * Set nested value in object using dot notation
   * @param {Object} obj - Object to modify
   * @param {string} path - Dot notation path
   * @param {*} value - Value to set
   */
  #setNestedValue(obj, path, value) {
    const keys = path.split('.');
    const lastKey = keys.pop();
    const target = keys.reduce((current, key) => {
      if (!current[key] || typeof current[key] !== 'object') {
        current[key] = {};
      }
      return current[key];
    }, obj);
    
    target[lastKey] = value;
  }

  /**
   * Persist state to localStorage
   * This is a common pattern in real applications
   */
  #persistState() {
    try {
      const stateToPersist = {
        user: this.#state.user,
        isAuthenticated: this.#state.isAuthenticated,
        preferences: this.#state.preferences
      };
      
      localStorage.setItem(this.#storageKey, JSON.stringify(stateToPersist));
    } catch (error) {
      console.warn('Failed to persist state:', error);
    }
  }

  /**
   * Load persisted state from localStorage
   */
  #loadPersistedState() {
    try {
      const persisted = localStorage.getItem(this.#storageKey);
      if (persisted) {
        const parsedState = JSON.parse(persisted);
        
        // Merge persisted state
        Object.assign(this.#state, parsedState);
      }
    } catch (error) {
      console.warn('Failed to load persisted state:', error);
    }
  }

  // Convenience methods for common state operations

  /**
   * Set user authentication state
   * @param {Object} user - User object
   * @param {boolean} isAuthenticated - Authentication status
   */
  setUser(user, isAuthenticated = true) {
    this.setState('user', user, true);
    this.setState('isAuthenticated', isAuthenticated, true);
    
    // Track analytics
    this.trackEvent('user_login', { userId: user?.id });
  }

  /**
   * Clear user authentication state
   */
  clearUser() {
    this.setState('user', null, true);
    this.setState('isAuthenticated', false, true);
    this.clearCache();
    
    // Track analytics
    this.trackEvent('user_logout');
  }

  /**
   * Set loading state
   * @param {boolean} isLoading - Loading status
   */
  setLoading(isLoading) {
    this.setState('isLoading', isLoading);
  }

  /**
   * Add notification
   * @param {Object} notification - Notification object
   */
  addNotification(notification) {
    const notifications = this.getState('notifications');
    notifications.push({
      ...notification,
      id: this.#generateId(),
      timestamp: Date.now()
    });
    
    this.setState('notifications', notifications);
  }

  /**
   * Remove notification
   * @param {string} id - Notification ID
   */
  removeNotification(id) {
    const notifications = this.getState('notifications');
    const filtered = notifications.filter(n => n.id !== id);
    this.setState('notifications', filtered);
  }

  /**
   * Add error
   * @param {Object} error - Error object
   */
  addError(error) {
    const errors = this.getState('errors');
    errors.push({
      ...error,
      id: this.#generateId(),
      timestamp: Date.now()
    });
    
    this.setState('errors', errors);
  }

  /**
   * Clear errors
   */
  clearErrors() {
    this.setState('errors', []);
  }

  /**
   * Set cache value
   * @param {string} key - Cache key
   * @param {*} value - Cache value
   * @param {number} ttl - Time to live in milliseconds
   */
  setCache(key, value, ttl = 300000) { // 5 minutes default
    this.#state.cache.set(key, {
      value,
      timestamp: Date.now(),
      ttl
    });
  }

  /**
   * Get cache value
   * @param {string} key - Cache key
   * @returns {*} - Cached value or null
   */
  getCache(key) {
    const cached = this.#state.cache.get(key);
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      return cached.value;
    }
    
    // Remove expired cache
    if (cached) {
      this.#state.cache.delete(key);
    }
    
    return null;
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.#state.cache.clear();
  }

  /**
   * Track analytics event
   * @param {string} event - Event name
   * @param {Object} data - Event data
   */
  trackEvent(event, data = {}) {
    const analytics = this.getState('analytics');
    analytics.userActions.push({
      event,
      data,
      timestamp: Date.now()
    });
    
    this.setState('analytics', analytics);
  }

  /**
   * Update page view
   * @param {string} page - Page name
   */
  updatePageView(page) {
    this.setState('currentPage', page);
    
    const analytics = this.getState('analytics');
    analytics.pageViews++;
    this.setState('analytics', analytics);
    
    this.trackEvent('page_view', { page });
  }

  /**
   * Generate unique ID
   * @returns {string} - Unique ID
   */
  #generateId() {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get application statistics
   * @returns {Object} - Application stats
   */
  getStats() {
    return {
      stateSize: JSON.stringify(this.#state).length,
      listeners: Array.from(this.#listeners.keys()).reduce((acc, key) => {
        acc[key] = this.#listeners.get(key).length;
        return acc;
      }, {}),
      cacheSize: this.#state.cache.size,
      analytics: this.#state.analytics
    };
  }

  /**
   * Reset application state
   * Useful for testing or logout
   */
  reset() {
    this.#state = {
      user: null,
      isAuthenticated: false,
      isLoading: false,
      isMenuOpen: false,
      currentPage: 'home',
      notifications: [],
      errors: [],
      preferences: {
        theme: 'light',
        language: 'es',
        notifications: true
      },
      cache: new Map(),
      analytics: {
        pageViews: 0,
        userActions: [],
        sessionStart: Date.now()
      }
    };
    
    this.clearCache();
    localStorage.removeItem(this.#storageKey);
  }
}

// Export singleton instance
window.AppState = AppState;




