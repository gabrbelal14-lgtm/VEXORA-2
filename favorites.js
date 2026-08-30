/**
 * VEXORA — Favorites (Wishlist) Page Logic
 * Handles loading favorites, removing items, and adding items to cart.
 */

// =============================================
//  DOM References
// =============================================
const favorites = {
  // Favorites grid
  favGrid: document.getElementById('favGrid'),
  loadingSpinner: document.getElementById('loadingSpinner'),
  emptyState: document.getElementById('emptyState'),

  // Favorites data
  favoritesList: [],
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize favorites page
 */
async function initFavorites() {
  try {
    // Check if user is authenticated
    const user = getCurrentUser();

    if (!user) {
      window.location.href = 'login.html';
      return;
    }

    // Show loading
    showLoading(true);

    // Load favorites
    await loadFavorites(user);

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing favorites:', error);
    showError('حدث خطأ في تحميل المفضلة. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load favorites from API
 */
async function loadFavorites(user) {
  try {
    const result = await getFavorites(user.userId);

    if (result.success && result.data) {
      // Get product details for each favorite
      const favItems = result.data;
      const products = [];

      for (const fav of favItems) {
        try {
          const productResult = await getProductDetails(fav.ProductID);
          if (productResult.success && productResult.data) {
            products.push({
              ...fav,
              product: productResult.data,
            });
          }
        } catch (e) {
          console.warn('Could not load product:', fav.ProductID);
        }
      }

      favorites.favoritesList = products;
      renderFavorites(products);

    } else {
      favorites.favoritesList = [];
      renderFavorites([]);
      if (result.message) {
        showError(result.message);
      }
    }
  } catch (error) {
    console.error('Error loading favorites:', error);
    throw error;
  }
}

// =============================================
//  RENDER FUNCTIONS
// =============================================

/**
 * Render favorites grid
 */
function renderFavorites(items) {
  const grid = favorites.favGrid;
  const empty = favorites.emptyState;

  if (!grid) return;

  if (items.length === 0) {
    if (empty) {
      empty.style.display = 'block';
    }
    grid.style.display = 'none';
    return;
  }

  if (empty) {
    empty.style.display = 'none';
  }
  grid.style.display = 'grid';

  let html = '';
  items.forEach((item, index) => {
    const product = item.product || {};
    const price = parseFloat(product.Price) || 0;
    const oldPrice = parseFloat(product.OldPrice) || 0;
    const rating = parseFloat(product.Rating) || 0;
    const sellerName = product.sellerName || 'VEXORA';
    const imageUrl = product.primaryImage || '';

    html += `
      <div class="fav-card" data-fav-id="${item.FavoriteID}" data-product-id="${product.ProductID}" data-index="${index}">
        <div class="fav-img">
          <img src="${imageUrl}" alt="${product.Title || 'منتج'}" 
               style="width: 100%; height: 100%; object-fit: cover;"
               onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2280%22 height=%2280%22 viewBox=%220 0 80 80%22%3E%3Crect width=%2280%22 height=%2280%22 fill=%22%23f1f5f9%22/%3E%3Ctext x=%2240%22 y=%2245%22 text-anchor=%22middle%22 font-size=%2232%22 fill=%22%2394a3b8%22%3E📦%3C/text%3E%3C/svg%3E'">
          <button class="remove-fav" data-index="${index}">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="fav-info">
          <div class="name">${product.Title || 'منتج'}</div>
          <div>
            <span class="price">${formatPrice(price)} EGP</span>
            ${oldPrice > price ? `<span class="old">${formatPrice(oldPrice)} EGP</span>` : ''}
          </div>
          <div class="seller">${sellerName}</div>
          <div style="display: flex; align-items: center; gap: 4px; color: var(--warning); font-size: 0.85rem; margin: 4px 0 8px;">
            <i class="fas fa-star"></i> ${rating.toFixed(1)}
          </div>
          <button class="add-btn" data-product-id="${product.ProductID}">
            <i class="fas fa-cart-plus"></i> أضف للسلة
          </button>
        </div>
      </div>
    `;
  });

  grid.innerHTML = html;

  // Add event listeners
  grid.querySelectorAll('.remove-fav').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const index = parseInt(this.dataset.index);
      removeFavorite(index);
    });
  });

  grid.querySelectorAll('.add-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const productId = this.dataset.productId;
      handleAddToCart(productId, this);
    });
  });

  grid.querySelectorAll('.fav-card').forEach(card => {
    card.addEventListener('click', function() {
      const productId = this.dataset.productId;
      if (productId) {
        window.location.href = `product-details.html?id=${productId}`;
      }
    });
  });
}

// =============================================
//  INTERACTION HANDLERS
// =============================================

/**
 * Remove from favorites
 */
async function removeFavorite(index) {
  const item = favorites.favoritesList[index];
  if (!item) return;

  if (!confirm('هل أنت متأكد من إزالة هذا المنتج من المفضلة؟')) {
    return;
  }

  const user = getCurrentUser();
  if (!user) return;

  try {
    const result = await removeFavorite(user.userId, item.ProductID);

    if (result.success) {
      // Remove from local data
      favorites.favoritesList.splice(index, 1);

      // Re-render
      renderFavorites(favorites.favoritesList);

      showSuccess('تم إزالة المنتج من المفضلة.');

    } else {
      showError(result.message || 'فشل إزالة المنتج.');
    }
  } catch (error) {
    console.error('Error removing favorite:', error);
    showError('حدث خطأ في إزالة المنتج.');
  }
}

/**
 * Handle add to cart
 */
async function handleAddToCart(productId, button) {
  const user = getCurrentUser();

  if (!user) {
    if (confirm('يرجى تسجيل الدخول لإضافة المنتجات إلى السلة.')) {
      window.location.href = 'login.html';
    }
    return;
  }

  const originalText = button.innerHTML;
  try {
    button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري...';
    button.disabled = true;

    const result = await addToCart(user.userId, productId, 1);

    if (result.success) {
      button.innerHTML = '<i class="fas fa-check"></i> تمت الإضافة';
      button.style.background = 'var(--success, #10B981)';
      updateCartCount();
    } else {
      button.innerHTML = originalText;
      button.style.background = 'var(--error, #EF4444)';
      setTimeout(() => {
        button.style.background = '';
      }, 2000);
      showError(result.message || 'فشل إضافة المنتج إلى السلة.');
    }
  } catch (error) {
    console.error('Add to cart error:', error);
    button.innerHTML = originalText;
    showError('حدث خطأ في إضافة المنتج إلى السلة.');
  } finally {
    setTimeout(() => {
      button.innerHTML = originalText;
      button.disabled = false;
      button.style.background = '';
    }, 1500);
  }
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show loading state
 */
function showLoading(isLoading) {
  const spinner = favorites.loadingSpinner;
  if (spinner) {
    spinner.style.display = isLoading ? 'flex' : 'none';
  }
}

/**
 * Show error message
 */
function showError(message) {
  const toast = document.createElement('div');
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 24px;
    right: 24px;
    background: var(--error, #EF4444);
    color: white;
    padding: 14px 24px;
    border-radius: 12px;
    font-weight: 700;
    box-shadow: 0 8px 24px rgba(0,0,0,0.15);
    z-index: 10000;
    max-width: 400px;
    animation: slideUp 0.3s ease;
  `;

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s';
    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 300);
  }, 4000);
}

/**
 * Show success message
 */
function showSuccess(message) {
  const toast = document.createElement('div');
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 24px;
    right: 24px;
    background: var(--success, #10B981);
    color: white;
    padding: 14px 24px;
    border-radius: 12px;
    font-weight: 700;
    box-shadow: 0 8px 24px rgba(0,0,0,0.15);
    z-index: 10000;
    max-width: 400px;
    animation: slideUp 0.3s ease;
  `;

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s';
    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 300);
  }, 3000);
}

/**
 * Format price with thousands separator
 */
function formatPrice(price) {
  if (isNaN(price)) return '0';
  return Math.round(price).toLocaleString('ar-EG');
}

/**
 * Update cart count badge
 */
async function updateCartCount() {
  const user = getCurrentUser();
  if (!user) return;

  try {
    const result = await getCart(user.userId);
    if (result.success && result.data) {
      const count = result.data.reduce((total, item) => total + parseInt(item.Quantity || 0), 0);
      const badges = document.querySelectorAll('.cart-badge, .badge-cart');
      badges.forEach(badge => {
        if (count > 0) {
          badge.textContent = count;
          badge.style.display = 'inline-block';
        } else {
          badge.style.display = 'none';
        }
      });
    }
  } catch (error) {
    console.warn('Could not update cart count:', error);
  }
}

/**
 * Get current user from session
 */
function getCurrentUser() {
  if (window.VexoraAuth && typeof window.VexoraAuth.getCurrentUser === 'function') {
    return window.VexoraAuth.getCurrentUser();
  }
  try {
    const session = localStorage.getItem('vexora_session');
    if (session) {
      const parsed = JSON.parse(session);
      return parsed.user || null;
    }
  } catch (e) {
    return null;
  }
  return null;
}

// =============================================
//  EVENT LISTENERS SETUP
// =============================================

/**
 * Setup all event listeners
 */
function setupEventListeners() {
  // Listen for cart updates from other tabs/windows
  window.addEventListener('storage', function(e) {
    if (e.key === 'vexora_session') {
      updateCartCount();
    }
  });
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize favorites page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFavorites);
} else {
  initFavorites();
}

// Expose public functions
window.VexoraFavorites = {
  initFavorites,
  loadFavorites,
  renderFavorites,
  removeFavorite,
  handleAddToCart,
};