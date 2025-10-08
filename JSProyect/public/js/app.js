/**
 * FiscalPOP Web Application - Main JavaScript
 * 
 * This file demonstrates real-world JavaScript patterns including:
 * - Design Patterns (Observer, Singleton, Factory, Strategy)
 * - Module architecture
 * - State management
 * - API communication
 * - Form validation
 * - Error handling
 * - Modern ES6+ features
 */

// ============================================================================
// APPLICATION INITIALIZATION
// ============================================================================

// Initialize core modules (Singleton pattern)
const appState = new AppState();
const notificationManager = new NotificationManager();
const apiClient = new ApiClient('http://localhost:3000/api');
const formValidator = new FormValidator();

// Configure API client with interceptors (Factory pattern)
apiClient.addRequestInterceptor((config) => {
  // Add authentication token if available
  const user = appState.getState('user');
  if (user && user.token) {
    config.headers.Authorization = `Bearer ${user.token}`;
  }
  return config;
});

apiClient.addResponseInterceptor((response) => {
  // Track API calls for analytics
  appState.trackEvent('api_call', {
    url: response.url,
    status: response.status
  });
  return response;
});

// Subscribe to state changes (Observer pattern)
appState.subscribe('isLoading', (isLoading) => {
  document.body.classList.toggle('loading', isLoading);
});

appState.subscribe('isAuthenticated', (isAuthenticated) => {
  updateAuthUI(isAuthenticated);
});

appState.subscribe('notifications', (notifications) => {
  updateNotificationBadge(notifications.length);
});

// ============================================================================
// DOM ELEMENT REFERENCES
// ============================================================================

// Cache DOM elements for better performance
const elements = {
  // Navigation elements
  mobileMenuToggle: document.getElementById('mobile-menu-toggle'),
  navbar: document.querySelector('.navbar'),
  navbarNav: document.querySelector('.navbar__nav'),
  
  // Hero section elements
  startFreeTrialBtn: document.getElementById('start-free-trial'),
  learnMoreBtn: document.getElementById('learn-more'),
  
  // Service cards
  serviceCards: document.querySelectorAll('.service-card'),
  
  // CTA buttons
  ctaButtons: document.querySelectorAll('.cta__btn, .service-card__btn'),
  
  // Smooth scroll links
  navLinks: document.querySelectorAll('a[href^="#"]')
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Debounce function to limit the rate of function execution
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} - Debounced function
 */
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Throttle function to limit the rate of function execution
 * @param {Function} func - Function to throttle
 * @param {number} limit - Time limit in milliseconds
 * @returns {Function} - Throttled function
 */
function throttle(func, limit) {
  let inThrottle;
  return function() {
    const args = arguments;
    const context = this;
    if (!inThrottle) {
      func.apply(context, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/**
 * Show loading state on buttons
 * @param {HTMLElement} button - Button element
 * @param {string} text - Loading text
 */
function showLoading(button, text = 'Cargando...') {
  button.disabled = true;
  button.dataset.originalText = button.textContent;
  button.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${text}`;
}

/**
 * Hide loading state on buttons
 * @param {HTMLElement} button - Button element
 */
function hideLoading(button) {
  button.disabled = false;
  button.textContent = button.dataset.originalText || button.textContent;
}

/**
 * Show notification to user
 * @param {string} message - Notification message
 * @param {string} type - Notification type (success, error, info)
 */
function showNotification(message, type = 'info') {
  // Create notification element
  const notification = document.createElement('div');
  notification.className = `notification notification--${type}`;
  notification.innerHTML = `
    <div class="notification__content">
      <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
      <span>${message}</span>
      <button class="notification__close" onclick="this.parentElement.parentElement.remove()">
        <i class="fas fa-times"></i>
      </button>
    </div>
  `;
  
  // Add styles if not already present
  if (!document.querySelector('#notification-styles')) {
    const styles = document.createElement('style');
    styles.id = 'notification-styles';
    styles.textContent = `
      .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 10000;
        background: white;
        border-radius: 8px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.1);
        padding: 16px;
        max-width: 400px;
        animation: slideIn 0.3s ease-out;
      }
      .notification--success { border-left: 4px solid #10b981; }
      .notification--error { border-left: 4px solid #ef4444; }
      .notification--info { border-left: 4px solid #3b82f6; }
      .notification__content {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .notification__close {
        background: none;
        border: none;
        cursor: pointer;
        color: #6b7280;
        margin-left: auto;
      }
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    `;
    document.head.appendChild(styles);
  }
  
  // Add to page
  document.body.appendChild(notification);
  
  // Auto remove after 5 seconds
  setTimeout(() => {
    if (notification.parentElement) {
      notification.remove();
    }
  }, 5000);
}

// ============================================================================
// NAVIGATION FUNCTIONALITY
// ============================================================================

/**
 * Toggle mobile menu
 */
function toggleMobileMenu() {
  appState.isMenuOpen = !appState.isMenuOpen;
  
  if (appState.isMenuOpen) {
    elements.navbarNav.style.display = 'flex';
    elements.navbarNav.style.flexDirection = 'column';
    elements.navbarNav.style.position = 'absolute';
    elements.navbarNav.style.top = '100%';
    elements.navbarNav.style.left = '0';
    elements.navbarNav.style.right = '0';
    elements.navbarNav.style.background = 'white';
    elements.navbarNav.style.padding = '1rem';
    elements.navbarNav.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
  } else {
    elements.navbarNav.style.display = 'none';
  }
}

/**
 * Close mobile menu when clicking outside
 * @param {Event} event - Click event
 */
function handleOutsideClick(event) {
  if (appState.isMenuOpen && !elements.navbar.contains(event.target)) {
    appState.isMenuOpen = false;
    elements.navbarNav.style.display = 'none';
  }
}

/**
 * Handle smooth scrolling for navigation links
 * @param {Event} event - Click event
 */
function handleSmoothScroll(event) {
  const href = event.target.getAttribute('href');
  
  // Only handle internal links
  if (href && href.startsWith('#')) {
    event.preventDefault();
    
    const targetId = href.substring(1);
    const targetElement = document.getElementById(targetId);
    
    if (targetElement) {
      // Close mobile menu if open
      if (appState.isMenuOpen) {
        toggleMobileMenu();
      }
      
      // Smooth scroll to target
      targetElement.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
      
      // Update active navigation link
      updateActiveNavLink(href);
    }
  }
}

/**
 * Update active navigation link based on scroll position
 * @param {string} href - Link href
 */
function updateActiveNavLink(href) {
  // Remove active class from all links
  document.querySelectorAll('.navbar__link').forEach(link => {
    link.classList.remove('navbar__link--active');
  });
  
  // Add active class to current link
  const activeLink = document.querySelector(`a[href="${href}"]`);
  if (activeLink) {
    activeLink.classList.add('navbar__link--active');
  }
}

// ============================================================================
// HERO SECTION FUNCTIONALITY
// ============================================================================

/**
 * Handle "Start Free Trial" button click
 * @param {Event} event - Click event
 */
async function handleStartFreeTrial(event) {
  event.preventDefault();
  
  // Set loading state (Singleton pattern)
  appState.setLoading(true);
  
  try {
    // Track user action (Analytics)
    appState.trackEvent('free_trial_started');
    
    // Simulate API call using our API client (Factory pattern)
    const response = await apiClient.post('/auth/register', {
      name: 'Usuario Demo',
      email: 'demo@fiscalpop.com',
      password: 'demo123456'
    });
    
    // Update application state
    appState.setUser(response.data.user, true);
    
    // Show success notification (Observer pattern)
    notificationManager.notify({
      type: 'success',
      title: '¡Registro exitoso!',
      message: 'Te hemos enviado un email de confirmación.',
      duration: 5000
    });
    
    // Track successful registration
    appState.trackEvent('registration_success', {
      userId: response.data.user.id
    });
    
  } catch (error) {
    console.error('Error starting free trial:', error);
    
    // Add error to state
    appState.addError({
      type: 'registration_error',
      message: error.message,
      details: error
    });
    
    // Show error notification
    notificationManager.notify({
      type: 'error',
      title: 'Error en el registro',
      message: 'No pudimos procesar tu registro. Inténtalo de nuevo.',
      duration: 7000
    });
    
  } finally {
    appState.setLoading(false);
  }
}

/**
 * Handle "Learn More" button click
 * @param {Event} event - Click event
 */
function handleLearnMore(event) {
  event.preventDefault();
  
  // Scroll to services section
  const servicesSection = document.getElementById('servicios');
  if (servicesSection) {
    servicesSection.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }
}

// ============================================================================
// SERVICE CARDS FUNCTIONALITY
// ============================================================================

/**
 * Handle service card button clicks
 * @param {Event} event - Click event
 */
async function handleServiceCardClick(event) {
  // Only handle button clicks, not the entire card
  if (!event.target.classList.contains('service-card__btn')) {
    return;
  }
  
  event.preventDefault();
  
  const button = event.target;
  const card = button.closest('.service-card');
  const serviceName = card.querySelector('.service-card__title').textContent;
  
  showLoading(button, 'Procesando...');
  
  try {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // In a real application, this would:
    // 1. Check if user is logged in
    // 2. Create subscription/plan
    // 3. Redirect to appropriate page
    
    showNotification(`¡Perfecto! Has seleccionado el plan "${serviceName}".`, 'success');
    
  } catch (error) {
    console.error('Error selecting service:', error);
    showNotification('Error al procesar la selección. Inténtalo de nuevo.', 'error');
  } finally {
    hideLoading(button);
  }
}

// ============================================================================
// SCROLL-BASED ANIMATIONS
// ============================================================================

/**
 * Handle scroll events for animations and navigation updates
 */
const handleScroll = throttle(() => {
  const scrollY = window.scrollY;
  
  // Update navbar background on scroll
  if (scrollY > 100) {
    elements.navbar.style.background = 'rgba(255, 255, 255, 0.95)';
    elements.navbar.style.backdropFilter = 'blur(10px)';
  } else {
    elements.navbar.style.background = 'white';
    elements.navbar.style.backdropFilter = 'none';
  }
  
  // Update active navigation link based on scroll position
  updateActiveNavLinkOnScroll();
}, 100);

/**
 * Update active navigation link based on scroll position
 */
function updateActiveNavLinkOnScroll() {
  const sections = document.querySelectorAll('section[id]');
  const scrollPos = window.scrollY + 100;
  
  sections.forEach(section => {
    const sectionTop = section.offsetTop;
    const sectionHeight = section.offsetHeight;
    const sectionId = section.getAttribute('id');
    
    if (scrollPos >= sectionTop && scrollPos < sectionTop + sectionHeight) {
      // Remove active class from all links
      document.querySelectorAll('.navbar__link').forEach(link => {
        link.classList.remove('navbar__link--active');
      });
      
      // Add active class to current section link
      const activeLink = document.querySelector(`a[href="#${sectionId}"]`);
      if (activeLink) {
        activeLink.classList.add('navbar__link--active');
      }
    }
  });
}

// ============================================================================
// FORM VALIDATION (for future forms)
// ============================================================================

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} - Is valid email
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate form data
 * @param {Object} formData - Form data to validate
 * @returns {Object} - Validation result
 */
function validateForm(formData) {
  const errors = {};
  
  if (!formData.name || formData.name.trim().length < 2) {
    errors.name = 'El nombre debe tener al menos 2 caracteres';
  }
  
  if (!formData.email || !isValidEmail(formData.email)) {
    errors.email = 'Por favor ingresa un email válido';
  }
  
  if (!formData.password || formData.password.length < 8) {
    errors.password = 'La contraseña debe tener al menos 8 caracteres';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

// ============================================================================
// API COMMUNICATION (for future backend integration)
// ============================================================================

/**
 * Make API request
 * @param {string} endpoint - API endpoint
 * @param {Object} options - Request options
 * @returns {Promise} - API response
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
    },
  };
  
  const config = { ...defaultOptions, ...options };
  
  try {
    const response = await fetch(url, config);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('API request failed:', error);
    throw error;
  }
}

/**
 * Register new user
 * @param {Object} userData - User registration data
 * @returns {Promise} - Registration result
 */
async function registerUser(userData) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData)
  });
}

/**
 * Login user
 * @param {Object} credentials - Login credentials
 * @returns {Promise} - Login result
 */
async function loginUser(credentials) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials)
  });
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Update authentication UI based on state
 * @param {boolean} isAuthenticated - Authentication status
 */
function updateAuthUI(isAuthenticated) {
  const loginBtn = document.querySelector('.navbar__link[href="#login"]');
  if (loginBtn) {
    if (isAuthenticated) {
      loginBtn.textContent = 'Mi Cuenta';
      loginBtn.href = '#dashboard';
    } else {
      loginBtn.textContent = 'Iniciar Sesión';
      loginBtn.href = '#login';
    }
  }
}

/**
 * Update notification badge
 * @param {number} count - Notification count
 */
function updateNotificationBadge(count) {
  let badge = document.querySelector('.notification-badge');
  if (!badge && count > 0) {
    badge = document.createElement('span');
    badge.className = 'notification-badge';
    const nav = document.querySelector('.navbar__nav');
    if (nav) {
      nav.appendChild(badge);
    }
  }
  
  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? 'inline-block' : 'none';
  }
}

/**
 * Initialize form validation
 * This demonstrates the Strategy pattern in action
 */
function initializeFormValidation() {
  // Contact form validation schema
  const contactSchema = {
    name: [
      { type: 'required' },
      { type: 'minLength', min: 2 }
    ],
    email: [
      { type: 'required' },
      { type: 'email' }
    ],
    message: [
      { type: 'required' },
      { type: 'minLength', min: 10 }
    ]
  };

  // Newsletter form validation schema
  const newsletterSchema = {
    email: [
      { type: 'required' },
      { type: 'email' }
    ]
  };

  // Apply validation to forms
  const contactForm = document.querySelector('#contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const result = formValidator.validateForm(contactForm, contactSchema);
      
      if (result.valid) {
        handleContactFormSubmit(contactForm);
      } else {
        result.errors.forEach(error => {
          const field = contactForm.querySelector(`[name="${error.field}"]`);
          if (field) {
            formValidator.showFieldError(field, error.message);
          }
        });
      }
    });
  }

  const newsletterForm = document.querySelector('#newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const result = formValidator.validateForm(newsletterForm, newsletterSchema);
      
      if (result.valid) {
        handleNewsletterSubmit(newsletterForm);
      } else {
        result.errors.forEach(error => {
          const field = newsletterForm.querySelector(`[name="${error.field}"]`);
          if (field) {
            formValidator.showFieldError(field, error.message);
          }
        });
      }
    });
  }
}

/**
 * Handle contact form submission
 * @param {HTMLElement} form - Contact form
 */
async function handleContactFormSubmit(form) {
  appState.setLoading(true);
  
  try {
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    
    const response = await apiClient.post('/contact', data);
    
    notificationManager.notify({
      type: 'success',
      title: 'Mensaje enviado',
      message: 'Gracias por contactarnos. Te responderemos pronto.',
      duration: 5000
    });
    
    form.reset();
    appState.trackEvent('contact_form_submitted');
    
  } catch (error) {
    notificationManager.notify({
      type: 'error',
      title: 'Error al enviar',
      message: 'No pudimos enviar tu mensaje. Inténtalo de nuevo.',
      duration: 7000
    });
  } finally {
    appState.setLoading(false);
  }
}

/**
 * Handle newsletter subscription
 * @param {HTMLElement} form - Newsletter form
 */
async function handleNewsletterSubmit(form) {
  appState.setLoading(true);
  
  try {
    const formData = new FormData(form);
    const email = formData.get('email');
    
    const response = await apiClient.post('/newsletter', { email });
    
    notificationManager.notify({
      type: 'success',
      title: '¡Suscrito!',
      message: 'Te has suscrito exitosamente a nuestro newsletter.',
      duration: 5000
    });
    
    form.reset();
    appState.trackEvent('newsletter_subscribed', { email });
    
  } catch (error) {
    notificationManager.notify({
      type: 'error',
      title: 'Error en suscripción',
      message: 'No pudimos suscribirte. Inténtalo de nuevo.',
      duration: 7000
    });
  } finally {
    appState.setLoading(false);
  }
}

// ============================================================================
// INITIALIZATION
// ============================================================================

/**
 * Initialize the application
 */
function init() {
  console.log('🚀 FiscalPOP Web Application Initialized with Design Patterns');
  
  // Initialize page view tracking
  appState.updatePageView('home');
  
  // Add event listeners
  if (elements.mobileMenuToggle) {
    elements.mobileMenuToggle.addEventListener('click', toggleMobileMenu);
  }
  
  if (elements.startFreeTrialBtn) {
    elements.startFreeTrialBtn.addEventListener('click', handleStartFreeTrial);
  }
  
  if (elements.learnMoreBtn) {
    elements.learnMoreBtn.addEventListener('click', handleLearnMore);
  }
  
  // Add click listeners to service cards
  elements.serviceCards.forEach(card => {
    card.addEventListener('click', handleServiceCardClick);
  });
  
  // Add click listeners to CTA buttons
  elements.ctaButtons.forEach(button => {
    if (!button.closest('.service-card')) { // Avoid duplicate listeners
      button.addEventListener('click', handleStartFreeTrial);
    }
  });
  
  // Add smooth scroll listeners to navigation links
  elements.navLinks.forEach(link => {
    link.addEventListener('click', handleSmoothScroll);
  });
  
  // Add scroll listener
  window.addEventListener('scroll', handleScroll);
  
  // Add outside click listener for mobile menu
  document.addEventListener('click', handleOutsideClick);
  
  // Initialize form validation
  initializeFormValidation();
  
  // Initialize scroll position
  handleScroll();
  
  // Show welcome message using our notification system
  setTimeout(() => {
    notificationManager.notify({
      type: 'success',
      title: '¡Bienvenido a FiscalPOP!',
      message: 'Tu aplicación de gestión fiscal está lista.',
      duration: 4000
    });
  }, 1000);
  
  // Log application statistics
  console.log('Application Statistics:', appState.getStats());
  console.log('Notification Manager Stats:', notificationManager.getStats());
  console.log('API Client Cache Stats:', apiClient.getCacheStats());
}

// ============================================================================
// ERROR HANDLING
// ============================================================================

/**
 * Global error handler
 * @param {Error} error - Error object
 * @param {string} context - Error context
 */
function handleError(error, context = 'Unknown') {
  console.error(`Error in ${context}:`, error);
  
  // Show user-friendly error message
  showNotification('Ha ocurrido un error inesperado. Por favor, inténtalo de nuevo.', 'error');
  
  // In production, you might want to send this to an error tracking service
  // like Sentry, LogRocket, etc.
}

// Set up global error handlers
window.addEventListener('error', (event) => {
  handleError(event.error, 'Global Error Handler');
});

window.addEventListener('unhandledrejection', (event) => {
  handleError(event.reason, 'Unhandled Promise Rejection');
});

// ============================================================================
// START THE APPLICATION
// ============================================================================

// Wait for DOM to be fully loaded before initializing
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Export functions for testing (if using modules)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    debounce,
    throttle,
    isValidEmail,
    validateForm,
    apiRequest,
    registerUser,
    loginUser
  };
}
