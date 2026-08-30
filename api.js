/**
 * VEXORA — API Layer
 * Handles all communication with the Google Apps Script backend.
 * Uses the API_URL from config.js.
 */

// Import the API base URL from the configuration file.
// Using a relative path assumes config.js is in the same directory.
// If your folder structure is different, adjust the import path accordingly.
// For example: import { API_URL } from './config.js';
// If using modules, ensure the script tag has type="module".

// Since config.js is loaded before api.js in the HTML, we can access the global variable.
// We'll use a global variable to ensure compatibility.
const API_BASE_URL = typeof API_URL !== 'undefined' ? API_URL : 'https://script.google.com/macros/s/AKfycbzcTHuMghy7hHNwF-8fpq_ccB46R3Yh2AKIOR_HcjPLASUDSpfFluLjGC2GW9TtzGxm/exec';

/**
 * Generic request handler for all API calls.
 * @param {string} endpoint - The API endpoint (e.g., 'GetProducts').
 * @param {Object} params - The parameters to send (will be appended as query string for GET or body for POST).
 * @param {string} method - HTTP method ('GET' or 'POST'). Defaults to 'GET'.
 * @param {Object} options - Additional fetch options.
 * @returns {Promise} - The parsed JSON response.
 */
async function apiRequest(endpoint, params = {}, method = 'GET', options = {}) {
  // Build URL with query parameters for GET requests
  let url = `${API_BASE_URL}?action=${encodeURIComponent(endpoint)}`;
  
  // For GET, append parameters to URL
  if (method === 'GET') {
    const queryParams = new URLSearchParams();
    // Add action parameter
    queryParams.append('action', endpoint);
    // Add other parameters
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && params[key] !== null) {
        queryParams.append(key, params[key]);
      }
    });
    url = `${API_BASE_URL}?${queryParams.toString()}`;
  }

  const fetchOptions = {
    method: method,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  // For POST, send parameters in the body
  if (method === 'POST') {
    fetchOptions.body = JSON.stringify({
      action: endpoint,
      ...params,
    });
  }

  try {
    const response = await fetch(url, fetchOptions);
    const data = await response.json();

    // Handle API error responses
    if (!data.success) {
      console.error(`API Error [${endpoint}]:`, data.message || 'Unknown error');
      // You can throw an error or return the error object
      return data;
    }

    return data;
  } catch (error) {
    console.error(`Network Error [${endpoint}]:`, error.message);
    return {
      success: false,
      message: 'Network error. Please check your connection.',
      error: error.message,
    };
  }
}

// =============================================
//  PUBLIC API FUNCTIONS
// =============================================

/**
 * Authentication
 */
async function login(email, password) {
  return apiRequest('Login', { email, password }, 'POST');
}

async function register(userData) {
  return apiRequest('Register', userData, 'POST');
}

async function getUserProfile(userId, role) {
  return apiRequest('GetProfile', { userId, role }, 'GET');
}

/**
 * Products
 */
async function getProducts(category = '', page = 1, limit = 20, sellerId = '', isFlashDeal = false) {
  return apiRequest('GetProducts', { category, page, limit, sellerId, isFlashDeal }, 'GET');
}

async function getProductDetails(productId) {
  return apiRequest('GetProductDetails', { productId }, 'GET');
}

async function addProduct(productData) {
  return apiRequest('AddProduct', productData, 'POST');
}

async function updateProduct(productData) {
  return apiRequest('UpdateProduct', productData, 'POST');
}

async function deleteProduct(productId, sellerId) {
  return apiRequest('DeleteProduct', { productId, sellerId }, 'POST');
}

/**
 * Cart
 */
async function getCart(userId) {
  return apiRequest('GetCart', { buyerId: userId }, 'GET');
}

async function addToCart(userId, productId, quantity = 1) {
  return apiRequest('AddToCart', { buyerId: userId, productId, quantity }, 'POST');
}

async function removeFromCart(userId, productId) {
  return apiRequest('RemoveFromCart', { buyerId: userId, productId }, 'POST');
}

async function updateCartQuantity(userId, productId, quantity) {
  return apiRequest('UpdateCartQuantity', { buyerId: userId, productId, quantity }, 'POST');
}

async function syncCart(userId, cartItems) {
  return apiRequest('SyncCart', { buyerId: userId, cartItems }, 'POST');
}

/**
 * Orders
 */
async function createOrder(orderData) {
  return apiRequest('CreateOrder', orderData, 'POST');
}

async function getOrders(userId, role = 'buyer', sellerId = '') {
  return apiRequest('GetOrders', { userId, userRole: role, buyerId: userId, sellerId }, 'GET');
}

async function updateOrderStatus(orderId, status) {
  return apiRequest('UpdateOrderStatus', { orderId, status }, 'POST');
}

/**
 * Favorites / Wishlist
 */
async function getFavorites(userId) {
  return apiRequest('GetFavorites', { buyerId: userId }, 'GET');
}

async function addFavorite(userId, productId) {
  return apiRequest('AddFavorite', { buyerId: userId, productId }, 'POST');
}

async function removeFavorite(userId, productId) {
  return apiRequest('RemoveFavorite', { buyerId: userId, productId }, 'POST');
}

async function toggleFavorite(userId, productId) {
  return apiRequest('ToggleFavorite', { buyerId: userId, productId }, 'POST');
}

/**
 * Reviews
 */
async function addReview(reviewData) {
  return apiRequest('AddReview', reviewData, 'POST');
}

async function getProductReviews(productId) {
  return apiRequest('GetProductReviews', { productId }, 'GET');
}

/**
 * Notifications
 */
async function getNotifications(userId) {
  return apiRequest('GetNotifications', { userId }, 'GET');
}

async function markNotificationAsRead(notificationId) {
  return apiRequest('MarkNotificationAsRead', { notificationId }, 'POST');
}

/**
 * Sellers & Stores
 */
async function getSellers() {
  return apiRequest('GetSellers', {}, 'GET');
}

async function getSellerStore(sellerId) {
  return apiRequest('GetSellerStore', { sellerId }, 'GET');
}

async function updateStoreSettings(storeData) {
  return apiRequest('UpdateStoreSettings', storeData, 'POST');
}

/**
 * Categories
 */
async function getCategories() {
  return apiRequest('GetCategories', {}, 'GET');
}

async function saveCategory(categoryData) {
  return apiRequest('SaveCategory', categoryData, 'POST');
}

/**
 * Admin
 */
async function adminGetAllOrders() {
  return apiRequest('AdminGetAllOrders', {}, 'GET');
}

async function adminGetAllUsers() {
  return apiRequest('AdminGetAllUsers', {}, 'GET');
}

async function adminApproveSeller(sellerId, status = 'APPROVED') {
  return apiRequest('AdminApproveSeller', { sellerId, status }, 'POST');
}

/**
 * Images
 */
async function uploadImage(base64Data, fileName, mimeType, folderType) {
  return apiRequest('UploadImage', { base64Data, fileName, mimeType, folderType }, 'POST');
}

async function uploadProductImages(productId, images) {
  return apiRequest('UploadProductImages', { productId, images }, 'POST');
}

async function deleteImage(fileId, imageId) {
  return apiRequest('DeleteImage', { fileId, imageId }, 'POST');
}

// Export functions for use in other modules
// If using ES modules, uncomment the export line below.
// export {
//   apiRequest,
//   login,
//   register,
//   getUserProfile,
//   getProducts,
//   getProductDetails,
//   addProduct,
//   updateProduct,
//   deleteProduct,
//   getCart,
//   addToCart,
//   removeFromCart,
//   updateCartQuantity,
//   syncCart,
//   createOrder,
//   getOrders,
//   updateOrderStatus,
//   getFavorites,
//   addFavorite,
//   removeFavorite,
//   toggleFavorite,
//   addReview,
//   getProductReviews,
//   getNotifications,
//   markNotificationAsRead,
//   getSellers,
//   getSellerStore,
//   updateStoreSettings,
//   getCategories,
//   saveCategory,
//   adminGetAllOrders,
//   adminGetAllUsers,
//   adminApproveSeller,
//   uploadImage,
//   uploadProductImages,
//   deleteImage,
// };