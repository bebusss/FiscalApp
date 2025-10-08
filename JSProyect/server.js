/**
 * FiscalPOP Web Application Server
 * 
 * This is a simple Express.js server that serves the FiscalPOP web application.
 * It demonstrates:
 * - Static file serving
 * - Basic API endpoints
 * - Error handling
 * - CORS configuration
 * - Environment configuration
 */

// Import required modules
const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

// Create Express application
const app = express();

// ============================================================================
// MIDDLEWARE CONFIGURATION
// ============================================================================

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"]
    }
  }
}));

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// Logging middleware
app.use(morgan('combined'));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ============================================================================
// STATIC FILE SERVING
// ============================================================================

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, 'public'), {
  // Cache static files for 1 hour in production
  maxAge: process.env.NODE_ENV === 'production' ? '1h' : '0'
}));

// ============================================================================
// API ROUTES
// ============================================================================

/**
 * Health check endpoint
 * GET /api/health
 */
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0'
  });
});

/**
 * Get application information
 * GET /api/info
 */
app.get('/api/info', (req, res) => {
  res.json({
    name: 'FiscalPOP',
    description: 'Excelente y comprensivos servicios de facturación en línea, finanzas y proyecciones para tus proyectos personales',
    version: '1.0.0',
    features: [
      'Facturación Personal',
      'Cotizaciones',
      'Presupuestos',
      'Proyecciones Financieras',
      'Conexión Bancaria',
      'Reportes Avanzados'
    ],
    plans: {
      free: {
        name: 'Facturación Personal',
        price: 0,
        features: ['Facturas ilimitadas', 'Plantillas personalizables', 'Envío automático por email']
      },
      professional: {
        name: 'Profesional',
        price: 29,
        features: ['Todo lo del plan gratuito', 'Conexión bancaria', 'Proyecciones automáticas', 'Presupuestos inteligentes']
      }
    }
  });
});

/**
 * Contact form submission (demo endpoint)
 * POST /api/contact
 */
app.post('/api/contact', (req, res) => {
  const { name, email, message, subject } = req.body;
  
  // Basic validation
  if (!name || !email || !message) {
    return res.status(400).json({
      success: false,
      message: 'Todos los campos son requeridos'
    });
  }
  
  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Por favor ingresa un email válido'
    });
  }
  
  // In a real application, you would:
  // 1. Save to database
  // 2. Send email notification
  // 3. Add to CRM system
  
  console.log('Contact form submission:', { name, email, subject, message });
  
  // Simulate processing delay
  setTimeout(() => {
    res.json({
      success: true,
      message: 'Mensaje enviado exitosamente. Te contactaremos pronto.',
      data: {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date().toISOString()
      }
    });
  }, 1000);
});

/**
 * Newsletter subscription (demo endpoint)
 * POST /api/newsletter
 */
app.post('/api/newsletter', (req, res) => {
  const { email } = req.body;
  
  if (!email) {
    return res.status(400).json({
      success: false,
      message: 'El email es requerido'
    });
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Por favor ingresa un email válido'
    });
  }
  
  // In a real application, you would:
  // 1. Add to mailing list
  // 2. Send welcome email
  // 3. Update analytics
  
  console.log('Newsletter subscription:', { email });
  
  res.json({
    success: true,
    message: '¡Te has suscrito exitosamente a nuestro newsletter!',
    data: {
      email,
      subscribedAt: new Date().toISOString()
    }
  });
});

/**
 * Demo user registration endpoint
 * POST /api/auth/register
 */
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  
  // Basic validation
  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Todos los campos son requeridos'
    });
  }
  
  if (password.length < 8) {
    return res.status(400).json({
      success: false,
      message: 'La contraseña debe tener al menos 8 caracteres'
    });
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Por favor ingresa un email válido'
    });
  }
  
  // In a real application, you would:
  // 1. Hash the password
  // 2. Save to database
  // 3. Send verification email
  // 4. Generate JWT token
  
  console.log('User registration:', { name, email });
  
  // Simulate processing delay
  setTimeout(() => {
    res.json({
      success: true,
      message: 'Usuario registrado exitosamente',
      data: {
        user: {
          id: Math.random().toString(36).substr(2, 9),
          name,
          email,
          createdAt: new Date().toISOString()
        },
        token: 'demo-jwt-token-' + Math.random().toString(36).substr(2, 9)
      }
    });
  }, 1500);
});

/**
 * Demo user login endpoint
 * POST /api/auth/login
 */
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email y contraseña son requeridos'
    });
  }
  
  // In a real application, you would:
  // 1. Find user in database
  // 2. Verify password hash
  // 3. Generate JWT token
  // 4. Update last login time
  
  console.log('User login attempt:', { email });
  
  // Simulate processing delay
  setTimeout(() => {
    res.json({
      success: true,
      message: 'Login exitoso',
      data: {
        user: {
          id: 'demo-user-id',
          name: 'Usuario Demo',
          email,
          lastLogin: new Date().toISOString()
        },
        token: 'demo-jwt-token-' + Math.random().toString(36).substr(2, 9)
      }
    });
  }, 1000);
});

// ============================================================================
// ERROR HANDLING MIDDLEWARE
// ============================================================================

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint no encontrado',
    path: req.originalUrl
  });
});

// Catch-all handler for SPA (Single Page Application)
// This ensures that all non-API routes serve the main HTML file
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  
  res.status(500).json({
    success: false,
    message: 'Error interno del servidor',
    ...(process.env.NODE_ENV === 'development' && { error: err.message })
  });
});

// ============================================================================
// SERVER CONFIGURATION
// ============================================================================

// Server configuration
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

// Start server
const server = app.listen(PORT, HOST, () => {
  console.log('🚀 FiscalPOP Web Application Server');
  console.log(`📱 Server running on http://${HOST}:${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📁 Serving static files from: ${path.join(__dirname, 'public')}`);
  console.log(`🔗 API endpoints available at: http://${HOST}:${PORT}/api`);
  console.log('');
  console.log('Available endpoints:');
  console.log('  GET  /api/health     - Health check');
  console.log('  GET  /api/info       - Application information');
  console.log('  POST /api/contact    - Contact form submission');
  console.log('  POST /api/newsletter - Newsletter subscription');
  console.log('  POST /api/auth/register - User registration');
  console.log('  POST /api/auth/login    - User login');
  console.log('');
  console.log('🎉 Ready to serve the FiscalPOP web application!');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    console.log('Process terminated');
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down gracefully...');
  server.close(() => {
    console.log('Process terminated');
  });
});

// Export app for testing
module.exports = app;
