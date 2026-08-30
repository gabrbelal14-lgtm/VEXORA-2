/**
 * VEXORA — Configuration
 * Centralized settings for the entire application.
 * Contains the API base URL and other environment variables.
 */

// =============================================
//  GOOGLE APPS SCRIPT WEB APP URL
// =============================================
// Replace the URL below with your deployed Google Apps Script Web App URL.
// Ensure there is no trailing slash at the end.
const API_URL = 'https://script.google.com/macros/s/AKfycbzcTHuMghy7hHNwF-8fpq_ccB46R3Yh2AKIOR_HcjPLASUDSpfFluLjGC2GW9TtzGxm/exec';

// =============================================
//  ENVIRONMENT DETECTION (Optional)
// =============================================
// If you need to use a different URL for local development vs production,
// you can use the following logic. This is optional and can be removed.
// For now, it uses the deployed URL for all environments.

// const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
// export const API_URL = isDevelopment
//   ? 'https://script.google.com/macros/s/dev-url/exec' // Development URL
//   : 'https://script.google.com/macros/s/AKfycbzcTHuMghy7hHNwF-8fpq_ccB46R3Yh2AKIOR_HcjPLASUDSpfFluLjGC2GW9TtzGxm/exec';

// =============================================
//  OTHER CONFIGURATIONS (Optional)
// =============================================
// You can add other global settings here, such as default currency, pagination limits, etc.

// export const DEFAULT_CURRENCY = 'EGP';
// export const DEFAULT_LOCALE = 'ar-EG';

console.log('VEXORA Config loaded. API_URL:', API_URL);