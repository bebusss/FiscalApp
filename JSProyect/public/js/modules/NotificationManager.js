/**
 * NotificationManager - Observer Pattern Implementation
 * 
 * This module implements a notification system using the Observer pattern.
 * In real applications, this would handle:
 * - Toast notifications
 * - In-app notifications
 * - Email notifications
 * - Push notifications
 * - Analytics tracking
 */

class NotificationManager {
  constructor() {
    // Private properties (using # for true privacy in modern JS)
    this.#observers = new Map();
    this.#notificationQueue = [];
    this.#isProcessing = false;
    this.#maxNotifications = 5;
    this.#defaultDuration = 5000;
    
    // Initialize the notification container
    this.#initializeContainer();
    
    // Bind methods to preserve context
    this.notify = this.notify.bind(this);
    this.addObserver = this.addObserver.bind(this);
    this.removeObserver = this.removeObserver.bind(this);
  }

  // Private properties
  #observers;
  #notificationQueue;
  #isProcessing;
  #maxNotifications;
  #defaultDuration;

  /**
   * Initialize the notification container in the DOM
   * This is a common pattern in real applications
   */
  #initializeContainer() {
    // Check if container already exists
    if (document.getElementById('notification-container')) {
      return;
    }

    const container = document.createElement('div');
    container.id = 'notification-container';
    container.className = 'notification-container';
    
    // Add styles if not already present
    if (!document.getElementById('notification-styles')) {
      const styles = document.createElement('style');
      styles.id = 'notification-styles';
      styles.textContent = `
        .notification-container {
          position: fixed;
          top: 20px;
          right: 20px;
          z-index: 10000;
          display: flex;
          flex-direction: column;
          gap: 12px;
          max-width: 400px;
          pointer-events: none;
        }
        
        .notification {
          background: white;
          border-radius: 8px;
          box-shadow: 0 10px 25px rgba(0,0,0,0.1);
          padding: 16px;
          border-left: 4px solid #3b82f6;
          animation: slideIn 0.3s ease-out;
          pointer-events: auto;
          position: relative;
          overflow: hidden;
        }
        
        .notification--success { border-left-color: #10b981; }
        .notification--error { border-left-color: #ef4444; }
        .notification--warning { border-left-color: #f59e0b; }
        .notification--info { border-left-color: #3b82f6; }
        
        .notification__content {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        
        .notification__icon {
          font-size: 20px;
          width: 24px;
          text-align: center;
        }
        
        .notification--success .notification__icon { color: #10b981; }
        .notification--error .notification__icon { color: #ef4444; }
        .notification--warning .notification__icon { color: #f59e0b; }
        .notification--info .notification__icon { color: #3b82f6; }
        
        .notification__text {
          flex: 1;
          font-size: 14px;
          color: #374151;
          line-height: 1.4;
        }
        
        .notification__close {
          background: none;
          border: none;
          cursor: pointer;
          color: #6b7280;
          padding: 4px;
          border-radius: 4px;
          transition: all 0.2s;
        }
        
        .notification__close:hover {
          background-color: #f3f4f6;
          color: #374151;
        }
        
        .notification__progress {
          position: absolute;
          bottom: 0;
          left: 0;
          height: 3px;
          background: rgba(0,0,0,0.1);
          animation: progress linear;
        }
        
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        
        @keyframes slideOut {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(100%); opacity: 0; }
        }
        
        @keyframes progress {
          from { width: 100%; }
          to { width: 0%; }
        }
      `;
      document.head.appendChild(styles);
    }
    
    document.body.appendChild(container);
  }

  /**
   * Add an observer to the notification system
   * This is the core of the Observer pattern
   * @param {string} type - Type of notification to observe
   * @param {Function} callback - Function to call when notification is sent
   */
  addObserver(type, callback) {
    if (!this.#observers.has(type)) {
      this.#observers.set(type, []);
    }
    this.#observers.get(type).push(callback);
  }

  /**
   * Remove an observer from the notification system
   * @param {string} type - Type of notification
   * @param {Function} callback - Function to remove
   */
  removeObserver(type, callback) {
    if (!this.#observers.has(type)) {
      return;
    }
    
    const observers = this.#observers.get(type);
    const index = observers.indexOf(callback);
    if (index > -1) {
      observers.splice(index, 1);
    }
  }

  /**
   * Notify all observers of a specific type
   * This is where the Observer pattern is executed
   * @param {string} type - Type of notification
   * @param {Object} data - Data to pass to observers
   */
  #notifyObservers(type, data) {
    if (!this.#observers.has(type)) {
      return;
    }
    
    this.#observers.get(type).forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error('Error in notification observer:', error);
      }
    });
  }

  /**
   * Create and show a notification
   * This is the main public method that applications use
   * @param {Object} options - Notification options
   */
  notify(options) {
    const {
      type = 'info',
      title = '',
      message = '',
      duration = this.#defaultDuration,
      persistent = false,
      actions = []
    } = options;

    // Validate notification type
    const validTypes = ['success', 'error', 'warning', 'info'];
    if (!validTypes.includes(type)) {
      console.warn(`Invalid notification type: ${type}. Using 'info' instead.`);
      type = 'info';
    }

    // Create notification data
    const notificationData = {
      id: this.#generateId(),
      type,
      title,
      message,
      duration,
      persistent,
      actions,
      timestamp: new Date()
    };

    // Add to queue
    this.#notificationQueue.push(notificationData);

    // Notify observers (this is the Observer pattern in action)
    this.#notifyObservers('notification', notificationData);
    this.#notifyObservers(type, notificationData);

    // Process queue
    this.#processQueue();

    return notificationData.id;
  }

  /**
   * Process the notification queue
   * This ensures we don't show too many notifications at once
   */
  #processQueue() {
    if (this.#isProcessing) {
      return;
    }

    this.#isProcessing = true;

    while (this.#notificationQueue.length > 0) {
      const notification = this.#notificationQueue.shift();
      this.#showNotification(notification);
    }

    this.#isProcessing = false;
  }

  /**
   * Show a notification in the UI
   * @param {Object} notification - Notification data
   */
  #showNotification(notification) {
    const container = document.getElementById('notification-container');
    if (!container) {
      console.error('Notification container not found');
      return;
    }

    // Remove excess notifications
    this.#cleanupNotifications(container);

    // Create notification element
    const notificationEl = this.#createNotificationElement(notification);
    container.appendChild(notificationEl);

    // Auto-remove if not persistent
    if (!notification.persistent && notification.duration > 0) {
      setTimeout(() => {
        this.#removeNotification(notificationEl);
      }, notification.duration);
    }
  }

  /**
   * Create notification DOM element
   * @param {Object} notification - Notification data
   * @returns {HTMLElement} - Notification element
   */
  #createNotificationElement(notification) {
    const el = document.createElement('div');
    el.className = `notification notification--${notification.type}`;
    el.dataset.notificationId = notification.id;

    // Get icon for notification type
    const icons = {
      success: 'fas fa-check-circle',
      error: 'fas fa-exclamation-circle',
      warning: 'fas fa-exclamation-triangle',
      info: 'fas fa-info-circle'
    };

    const icon = icons[notification.type] || icons.info;

    // Create content
    el.innerHTML = `
      <div class="notification__content">
        <i class="notification__icon ${icon}"></i>
        <div class="notification__text">
          ${notification.title ? `<strong>${notification.title}</strong><br>` : ''}
          ${notification.message}
        </div>
        <button class="notification__close" onclick="this.closest('.notification').remove()">
          <i class="fas fa-times"></i>
        </button>
      </div>
      ${!notification.persistent ? '<div class="notification__progress" style="animation-duration: ' + notification.duration + 'ms"></div>' : ''}
    `;

    return el;
  }

  /**
   * Remove excess notifications
   * @param {HTMLElement} container - Notification container
   */
  #cleanupNotifications(container) {
    const notifications = container.querySelectorAll('.notification');
    if (notifications.length >= this.#maxNotifications) {
      // Remove oldest notifications
      const toRemove = notifications.length - this.#maxNotifications + 1;
      for (let i = 0; i < toRemove; i++) {
        this.#removeNotification(notifications[i]);
      }
    }
  }

  /**
   * Remove a notification with animation
   * @param {HTMLElement} notificationEl - Notification element
   */
  #removeNotification(notificationEl) {
    if (!notificationEl || !notificationEl.parentNode) {
      return;
    }

    notificationEl.style.animation = 'slideOut 0.3s ease-in';
    setTimeout(() => {
      if (notificationEl.parentNode) {
        notificationEl.parentNode.removeChild(notificationEl);
      }
    }, 300);
  }

  /**
   * Generate unique ID for notifications
   * @returns {string} - Unique ID
   */
  #generateId() {
    return `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Clear all notifications
   * Useful for cleanup or testing
   */
  clearAll() {
    const container = document.getElementById('notification-container');
    if (container) {
      container.innerHTML = '';
    }
    this.#notificationQueue = [];
  }

  /**
   * Get notification statistics
   * Useful for analytics and debugging
   * @returns {Object} - Statistics
   */
  getStats() {
    const container = document.getElementById('notification-container');
    const visibleCount = container ? container.querySelectorAll('.notification').length : 0;
    
    return {
      visible: visibleCount,
      queued: this.#notificationQueue.length,
      observers: Array.from(this.#observers.keys()).reduce((acc, key) => {
        acc[key] = this.#observers.get(key).length;
        return acc;
      }, {})
    };
  }
}

// Export for use in other modules
// In a real application, this would be part of a module system
window.NotificationManager = NotificationManager;



