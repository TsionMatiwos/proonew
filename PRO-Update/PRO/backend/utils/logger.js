import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Log levels
const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3
};

// Current log level based on environment
const currentLogLevel = process.env.NODE_ENV === 'production' 
  ? LOG_LEVELS.INFO 
  : LOG_LEVELS.DEBUG;

// Ensure logs directory exists
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Helper to get current date string for log files
const getLogFileName = (type) => {
  const date = new Date().toISOString().split('T')[0];
  return `${type}-${date}.log`;
};

// Helper to format log entry
const formatLogEntry = (level, message, meta = {}) => {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    level,
    message,
    ...meta
  };
  
  // In production, don't log sensitive data
  if (process.env.NODE_ENV === 'production') {
    delete logEntry.password;
    delete logEntry.token;
    delete logEntry.faceEmbedding;
  }
  
  return JSON.stringify(logEntry);
};

// Write to log file
const writeToFile = (filename, data) => {
  try {
    fs.appendFileSync(path.join(logsDir, filename), data + '\n');
  } catch (error) {
    console.error('Failed to write to log file:', error);
  }
};

// Main logger functions
const logger = {
  error: (message, meta = {}) => {
    if (currentLogLevel >= LOG_LEVELS.ERROR) {
      const logEntry = formatLogEntry('ERROR', message, meta);
      console.error(logEntry);
      writeToFile(getLogFileName('error'), logEntry);
    }
  },

  warn: (message, meta = {}) => {
    if (currentLogLevel >= LOG_LEVELS.WARN) {
      const logEntry = formatLogEntry('WARN', message, meta);
      console.warn(logEntry);
      writeToFile(getLogFileName('warn'), logEntry);
    }
  },

  info: (message, meta = {}) => {
    if (currentLogLevel >= LOG_LEVELS.INFO) {
      const logEntry = formatLogEntry('INFO', message, meta);
      console.log(logEntry);
      writeToFile(getLogFileName('info'), logEntry);
    }
  },

  debug: (message, meta = {}) => {
    if (currentLogLevel >= LOG_LEVELS.DEBUG) {
      const logEntry = formatLogEntry('DEBUG', message, meta);
      console.log(logEntry);
      writeToFile(getLogFileName('debug'), logEntry);
    }
  },

  // Security-specific logging
  security: (event, details = {}) => {
    const securityLog = {
      event,
      timestamp: new Date().toISOString(),
      ip: details.ip || 'unknown',
      userAgent: details.userAgent || 'unknown',
      userId: details.userId || null,
      email: details.email || null,
      ...details
    };

    // Remove sensitive data
    delete securityLog.password;
    delete securityLog.token;
    delete securityLog.faceEmbedding;

    const logEntry = JSON.stringify(securityLog);
    console.log(`[SECURITY] ${logEntry}`);
    writeToFile(getLogFileName('security'), logEntry);
  },

  // Audit logging for important actions
  audit: (action, userId, details = {}) => {
    const auditLog = {
      action,
      userId,
      timestamp: new Date().toISOString(),
      ...details
    };

    const logEntry = JSON.stringify(auditLog);
    console.log(`[AUDIT] ${logEntry}`);
    writeToFile(getLogFileName('audit'), logEntry);
  }
};

// Request logging middleware
export const requestLogger = (req, res, next) => {
  const start = Date.now();
  
  // Log request
  logger.info('Request started', {
    method: req.method,
    url: req.url,
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.get('User-Agent')
  });

  // Log response when finished
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logLevel = res.statusCode >= 400 ? 'warn' : 'info';
    
    logger[logLevel]('Request completed', {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip || req.connection.remoteAddress
    });
  });

  next();
};

// Error logging middleware
export const errorLogger = (err, req, res, next) => {
  logger.error('Unhandled error', {
    error: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    method: req.method,
    url: req.url,
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.get('User-Agent')
  });

  next(err);
};

export { logger as default };
