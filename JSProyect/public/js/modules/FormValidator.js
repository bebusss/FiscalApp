/**
 * FormValidator - Strategy Pattern Implementation
 * 
 * This module implements form validation using the Strategy pattern.
 * In real applications, this would handle:
 * - Different validation strategies for different field types
 * - Real-time validation
 * - Custom validation rules
 * - Internationalization
 * - Accessibility features
 */

class FormValidator {
  constructor() {
    // Validation strategies (Strategy pattern)
    this.#strategies = new Map([
      ['required', this.#requiredStrategy.bind(this)],
      ['email', this.#emailStrategy.bind(this)],
      ['password', this.#passwordStrategy.bind(this)],
      ['minLength', this.#minLengthStrategy.bind(this)],
      ['maxLength', this.#maxLengthStrategy.bind(this)],
      ['numeric', this.#numericStrategy.bind(this)],
      ['phone', this.#phoneStrategy.bind(this)],
      ['url', this.#urlStrategy.bind(this)],
      ['date', this.#dateStrategy.bind(this)],
      ['custom', this.#customStrategy.bind(this)]
    ]);

    // Error messages
    this.#messages = {
      required: 'Este campo es requerido',
      email: 'Por favor ingresa un email válido',
      password: 'La contraseña debe tener al menos 8 caracteres',
      minLength: 'Debe tener al menos {min} caracteres',
      maxLength: 'No puede tener más de {max} caracteres',
      numeric: 'Solo se permiten números',
      phone: 'Por favor ingresa un número de teléfono válido',
      url: 'Por favor ingresa una URL válida',
      date: 'Por favor ingresa una fecha válida',
      custom: 'Valor inválido'
    };

    // Validation state
    this.#validationState = new Map();
  }

  // Private properties
  #strategies;
  #messages;
  #validationState;

  /**
   * Validate a form field
   * @param {HTMLElement} field - Form field element
   * @param {Array} rules - Validation rules
   * @returns {Object} - Validation result
   */
  validateField(field, rules) {
    const value = field.value.trim();
    const fieldName = field.name || field.id || 'unknown';
    const errors = [];

    // Clear previous validation state
    this.#clearFieldValidation(field);

    // Apply each validation rule
    for (const rule of rules) {
      const strategy = this.#getStrategy(rule.type);
      if (strategy) {
        const result = strategy(value, rule);
        if (!result.valid) {
          errors.push({
            type: rule.type,
            message: this.#getMessage(rule.type, rule),
            field: fieldName
          });
        }
      }
    }

    // Update validation state
    this.#validationState.set(fieldName, {
      valid: errors.length === 0,
      errors,
      value,
      timestamp: Date.now()
    });

    // Apply visual feedback
    this.#applyValidationFeedback(field, errors.length === 0);

    return {
      valid: errors.length === 0,
      errors,
      field: fieldName
    };
  }

  /**
   * Validate entire form
   * @param {HTMLElement} form - Form element
   * @param {Object} schema - Validation schema
   * @returns {Object} - Form validation result
   */
  validateForm(form, schema) {
    const fields = form.querySelectorAll('input, textarea, select');
    const results = [];
    let isValid = true;

    for (const field of fields) {
      const fieldName = field.name || field.id;
      if (fieldName && schema[fieldName]) {
        const result = this.validateField(field, schema[fieldName]);
        results.push(result);
        if (!result.valid) {
          isValid = false;
        }
      }
    }

    return {
      valid: isValid,
      results,
      errors: results.flatMap(r => r.errors)
    };
  }

  /**
   * Get validation strategy
   * @param {string} type - Strategy type
   * @returns {Function} - Strategy function
   */
  #getStrategy(type) {
    return this.#strategies.get(type);
  }

  /**
   * Get error message
   * @param {string} type - Message type
   * @param {Object} rule - Validation rule
   * @returns {string} - Error message
   */
  #getMessage(type, rule) {
    let message = this.#messages[type] || this.#messages.custom;
    
    // Replace placeholders
    if (rule.min !== undefined) {
      message = message.replace('{min}', rule.min);
    }
    if (rule.max !== undefined) {
      message = message.replace('{max}', rule.max);
    }
    
    return message;
  }

  // Validation Strategies (Strategy Pattern Implementation)

  /**
   * Required field strategy
   * @param {string} value - Field value
   * @param {Object} rule - Validation rule
   * @returns {Object} - Validation result
   */
  #requiredStrategy(value, rule) {
    return {
      valid: value.length > 0,
      message: this.#messages.required
    };
  }

  /**
   * Email validation strategy
   * @param {string} value - Field value
   * @param {Object} rule - Validation rule
   * @returns {Object} - Validation result
   */
  #emailStrategy(value, rule) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return {
      valid: value.length === 0 || emailRegex.test(value),
      message: this.#messages.email
    };
  }

  /**
   * Password validation strategy
   * @param {string} value - Field value
   * @param {Object} rule - Validation rule
   * @returns {Object} - Validation result
   */
  #passwordStrategy(value, rule) {
    const minLength = rule.minLength || 8;
    const hasUpperCase = /[A-Z]/.test(value);
    const hasLowerCase = /[a-z]/.test(value);
    const hasNumbers = /\d/.test(value);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(value);

    const valid = value.length >= minLength && 
                  (rule.requireUpperCase ? hasUpperCase : true) &&
                  (rule.requireLowerCase ? hasLowerCase : true) &&
                  (rule.requireNumbers ? hasNumbers : true) &&
                  (rule.requireSpecialChar ? hasSpecialChar : true);

    return {
      valid,
      message: this.#messages.password
    };
  }

  /**
   * Minimum length strategy
   * @param {string} value - Field value
   * @param {Object} rule - Validation rule
   * @returns {Object} - Validation result
   */
  #minLengthStrategy(value, rule) {
    return {
      valid: value.length === 0 || value.length >= rule.min,
      message: this.#getMessage('minLength', rule)
    };
  }

  /**
   * Maximum length strategy
   * @param {string} value - Field value
   * @param {Object} rule - Validation rule
   * @returns {Object} - Validation result
   */
  #maxLengthStrategy(value, rule) {
    return {
      valid: value.length <= rule.max,
      message: this.#getMessage('maxLength', rule)
    };
  }

  /**
   * Numeric validation strategy
   * @param {string} value - Field value
   * @param {Object} rule - Validation rule
   * @returns {Object} - Validation result
   */
  #numericStrategy(value, rule) {
    const numericRegex = /^\d+$/;
    return {
      valid: value.length === 0 || numericRegex.test(value),
      message: this.#messages.numeric
    };
  }

  /**
   * Phone validation strategy
   * @param {string} value - Field value
   * @param {Object} rule - Validation rule
   * @returns {Object} - Validation result
   */
  #phoneStrategy(value, rule) {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return {
      valid: value.length === 0 || phoneRegex.test(value.replace(/\s/g, '')),
      message: this.#messages.phone
    };
  }

  /**
   * URL validation strategy
   * @param {string} value - Field value
   * @param {Object} rule - Validation rule
   * @returns {Object} - Validation result
   */
  #urlStrategy(value, rule) {
    try {
      new URL(value);
      return { valid: true };
    } catch {
      return {
        valid: value.length === 0,
        message: this.#messages.url
      };
    }
  }

  /**
   * Date validation strategy
   * @param {string} value - Field value
   * @param {Object} rule - Validation rule
   * @returns {Object} - Validation result
   */
  #dateStrategy(value, rule) {
    const date = new Date(value);
    const isValid = value.length === 0 || !isNaN(date.getTime());
    
    return {
      valid: isValid,
      message: this.#messages.date
    };
  }

  /**
   * Custom validation strategy
   * @param {string} value - Field value
   * @param {Object} rule - Validation rule
   * @returns {Object} - Validation result
   */
  #customStrategy(value, rule) {
    if (typeof rule.validator === 'function') {
      const result = rule.validator(value);
      return {
        valid: result === true || result.valid === true,
        message: result.message || this.#messages.custom
      };
    }
    
    return { valid: true };
  }

  /**
   * Clear field validation state
   * @param {HTMLElement} field - Form field
   */
  #clearFieldValidation(field) {
    field.classList.remove('valid', 'invalid');
    field.removeAttribute('aria-invalid');
    
    // Remove existing error message
    const existingError = field.parentNode.querySelector('.field-error');
    if (existingError) {
      existingError.remove();
    }
  }

  /**
   * Apply validation feedback to field
   * @param {HTMLElement} field - Form field
   * @param {boolean} isValid - Validation result
   */
  #applyValidationFeedback(field, isValid) {
    if (isValid) {
      field.classList.add('valid');
      field.classList.remove('invalid');
      field.setAttribute('aria-invalid', 'false');
    } else {
      field.classList.add('invalid');
      field.classList.remove('valid');
      field.setAttribute('aria-invalid', 'true');
    }
  }

  /**
   * Show field error message
   * @param {HTMLElement} field - Form field
   * @param {string} message - Error message
   */
  showFieldError(field, message) {
    this.#clearFieldValidation(field);
    
    const errorEl = document.createElement('div');
    errorEl.className = 'field-error';
    errorEl.textContent = message;
    errorEl.setAttribute('role', 'alert');
    
    field.parentNode.appendChild(errorEl);
    field.classList.add('invalid');
    field.setAttribute('aria-invalid', 'true');
  }

  /**
   * Add custom validation rule
   * @param {string} name - Rule name
   * @param {Function} strategy - Validation strategy
   * @param {string} message - Error message
   */
  addRule(name, strategy, message) {
    this.#strategies.set(name, strategy);
    this.#messages[name] = message;
  }

  /**
   * Get validation state for field
   * @param {string} fieldName - Field name
   * @returns {Object} - Validation state
   */
  getFieldState(fieldName) {
    return this.#validationState.get(fieldName) || null;
  }

  /**
   * Get all validation states
   * @returns {Object} - All validation states
   */
  getAllStates() {
    return Object.fromEntries(this.#validationState);
  }

  /**
   * Clear all validation states
   */
  clearAllStates() {
    this.#validationState.clear();
  }

  /**
   * Set custom error messages
   * @param {Object} messages - Custom messages
   */
  setMessages(messages) {
    Object.assign(this.#messages, messages);
  }
}

// Export for use in other modules
window.FormValidator = FormValidator;




