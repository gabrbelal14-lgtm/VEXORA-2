/**
 * VEXORA — Homepage Logic
 * Handles homepage functionality including:
 * - Hero section (search)
 * - Popular categories
 * - Flash deals
 * - Recommended products
 * - New arrivals
 * - Top sellers
 * - Product card interactions (add to cart, favorites)
 */

// =============================================
//  DOM References
// =============================================
const home = {
  // Search
  heroSearchForm: document.getElementById('heroSearchForm'),
  heroSearchInput: document.getElementById('heroSearchInput'),

  // Categories
  categoriesGrid: document.getElementById('categoriesGrid'),

  // Products
  flashDealsGrid: document.getElementById('flashDealsGrid'),
  recommendedGrid: document.getElementById('recommendedGrid'),
  newArrivalsGrid: document.getElementById('newArrivalsGrid'),

  // Top Sellers
  topSellersContainer: document.getElementById('topSellersContainer'),

  // Loading states
  loadingOverlay: document.getElementById('loadingOverlay'),

  // Empty states
  emptyState: document.getElementById('emptyState'),
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize homepage
 */
async function initHome() {
  try {
    // Show loading state
    showLoading(true);

    // Load all homepage data in parallel
    const [categories, flashDeals, recommended, newArrivals, topSellers] = await Promise.all([
      loadCategories(),
      loadFlashDeals(),
      loadRecommendedProducts(),
      loadNewArrivals(),
      loadTopSellers(),
    ]);

    // Render data
    renderCategories(categories);
    renderFlashDeals(flashDeals);
    renderRecommendedProducts(recommended);
    renderNewArrivals(newArrivals);
    renderTopSellers(topSellers);

    // Setup event listeners
    setupEventListeners();

    // Initialize cart count
    updateCartCount();

  } catch (error) {
    console.error('Error loading homepage:', error);
    showError('حدث خطأ في تحميل البيانات. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load categories from API
 */
async function loadCategories() {
  try {
    const result = await getCategories();
    if (result.success && result.data) {
      return result.data;
    }
    // Fallback to default categories if API fails
    return getDefaultCategories();
  } catch (error) {
    console.warn('Error loading categories, using defaults:', error);
    return getDefaultCategories();
  }
}

/**
 * Load flash deals from API
 */
async function loadFlashDeals() {
  try {
    const result = await getProducts('', 1, 8, '', true);
    if (result.success && result.data) {
      return result.data;
    }
    return [];
  } catch (error) {
    console.warn('Error loading flash deals:', error);
    return [];
  }
}

/**
 * Load recommended products from API
 */
async function loadRecommendedProducts() {
  try {
    const result = await getProducts('', 1, 8);
    if (result.success && result.data) {
      return result.data;
    }
    return [];
  } catch (error) {
    console.warn('Error loading recommended products:', error);
    return [];
  }
}

/**
 * Load new arrivals from API
 */
async function loadNewArrivals() {
  try {
    // Get products sorted by newest (most recent CreatedAt)
    const result = await getProducts('', 1, 6);
    if (result.success && result.data) {
      // Sort by CreatedAt descending (newest first)
      return result.data.sort((a, b) => {
        return new Date(b.CreatedAt) - new Date(a.CreatedAt);
      }).slice(0, 6);
    }
    return [];
  } catch (error) {
    console.warn('Error loading new arrivals:', error);
    return [];
  }
}

/**
 * Load top sellers from API
 */
async function loadTopSellers() {
  try {
    const result = await getSellers();
    if (result.success && result.data) {
      // Sort by rating and products count
      return result.data
        .filter(s => s.Status === 'APPROVED' || s.Status === 'ACTIVE')
        .sort((a, b) => {
          const ratingA = parseFloat(a.Rating) || 0;
          const ratingB = parseFloat(b.Rating) || 0;
          return ratingB - ratingA;
        })
        .slice(0, 6);
    }
    return [];
  } catch (error) {
    console.warn('Error loading top sellers:', error);
    return [];
  }
}

// =============================================
//  RENDER FUNCTIONS
// =============================================

/**
 * Render categories to the grid
 */
function renderCategories(categories) {
  const container = home.categoriesGrid;
  if (!container) return;

  if (!categories || categories.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <p style="color: var(--text-secondary);">لا توجد تصنيفات متاحة حالياً.</p>
      </div>
    `;
    return;
  }

  // Category icons mapping
  const iconMap = {
    'إلكترونيات': 'fa-mobile-alt',
    'أزياء': 'fa-tshirt',
    'منزل ومطبخ': 'fa-home',
    'كتب وقرطاسية': 'fa-book',
    'أطفال وألعاب': 'fa-baby',
    'رياضة ورحلات': 'fa-futbol',
    'سيارات وملحقاتها': 'fa-car',
    'مجوهرات وساعات': 'fa-gem',
    'جمال وعناية': 'fa-leaf',
    'تكنولوجيا المستقبل': 'fa-robot',
    'مستلزمات حيوانات': 'fa-paw',
    'أدوات ومواد بناء': 'fa-tools',
  };

  let html = '';
  categories.forEach(category => {
    const icon = iconMap[category.Name] || 'fa-tag';
    html += `
      <div class="category-card" data-category-id="${category.CategoryID}">
        <i class="fas ${icon}"></i>
        <span>${category.Name}</span>
        <span style="font-size: 0.7rem; color: var(--text-secondary); display: block; margin-top: 4px;">
          ${category.productCount || 0} منتج
        </span>
      </div>
    `;
  });

  container.innerHTML = html;

  // Add click listeners to category cards
  container.querySelectorAll('.category-card').forEach(card => {
    card.addEventListener('click', function() {
      const categoryId = this.dataset.categoryId;
      window.location.href = `pages/products.html?category=${categoryId}`;
    });
  });
}

/**
 * Render products to a grid
 */
function renderProducts(container, products, title = '') {
  if (!container) return;

  if (!products || products.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <p style="color: var(--text-secondary);">لا توجد منتجات متاحة حالياً.</p>
      </div>
    `;
    return;
  }

  let html = '';
  products.forEach(product => {
    const discount = product.OldPrice && parseFloat(product.OldPrice) > parseFloat(product.Price)
      ? Math.round(((parseFloat(product.OldPrice) - parseFloat(product.Price)) / parseFloat(product.OldPrice)) * 100)
      : 0;

    const price = parseFloat(product.Price) || 0;
    const oldPrice = parseFloat(product.OldPrice) || 0;
    const rating = parseFloat(product.Rating) || 0;
    const reviewCount = product.reviews ? product.reviews.length : 0;

    html += `
      <div class="product-card" data-product-id="${product.ProductID}">
        <div class="product-img">
          <img src="${product.primaryImage || ''}" alt="${product.Title}" 
               style="width: 100%; height: 100%; object-fit: cover;"
               onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2280%22 height=%2280%22 viewBox=%220 0 80 80%22%3E%3Crect width=%2280%22 height=%2280%22 fill=%22%23f1f5f9%22/%3E%3Ctext x=%2240%22 y=%2245%22 text-anchor=%22middle%22 font-size=%2232%22 fill=%22%2394a3b8%22%3E📦%3C/text%3E%3C/svg%3E'">
          ${discount > 0 ? `<span class="discount">-${discount}%</span>` : ''}
          <button class="fav" data-product-id="${product.ProductID}">
            <i class="far fa-heart"></i>
          </button>
        </div>
        <div class="product-info">
          <div class="name">${product.Title || 'منتج'}</div>
          <div class="rating">
            <i class="fas fa-star"></i> ${rating.toFixed(1)} (${reviewCount})
          </div>
          <div class="seller">بواسطة ${product.sellerName || 'VEXORA'}</div>
          <div class="price-row">
            <span class="current">${formatPrice(price)} EGP</span>
            ${oldPrice > price ? `<span class="old">${formatPrice(oldPrice)} EGP</span>` : ''}
          </div>
          <button class="add-btn" data-product-id="${product.ProductID}">
            <i class="fas fa-cart-plus"></i> أضف للسلة
          </button>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;

  // Add event listeners to product cards
  container.querySelectorAll('.add-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      handleAddToCart(this.dataset.productId, this);
    });
  });

  container.querySelectorAll('.fav').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      handleToggleFavorite(this.dataset.productId, this);
    });
  });

  container.querySelectorAll('.product-card').forEach(card => {
    card.addEventListener('click', function() {
      const productId = this.dataset.productId;
      if (productId) {
        window.location.href = `pages/product-details.html?id=${productId}`;
      }
    });
  });
}

/**
 * Render flash deals
 */
function renderFlashDeals(products) {
  renderProducts(home.flashDealsGrid, products);
}

/**
 * Render recommended products
 */
function renderRecommendedProducts(products) {
  renderProducts(home.recommendedGrid, products);
}

/**
 * Render new arrivals
 */
function renderNewArrivals(products) {
  renderProducts(home.newArrivalsGrid, products);
}

/**
 * Render top sellers
 */
function renderTopSellers(sellers) {
  const container = home.topSellersContainer;
  if (!container) return;

  if (!sellers || sellers.length === 0) {
    container.innerHTML = `
      <div style="color: var(--text-secondary); text-align: center; padding: 20px;">
        لا يوجد بائعون متاحون حالياً.
      </div>
    `;
    return;
  }

  const storeColors = ['var(--primary)', 'var(--secondary)', 'var(--accent)', 'var(--warning)', 'var(--success)', '#F59E0B'];

  let html = '';
  sellers.forEach((seller, index) => {
    const color = storeColors[index % storeColors.length];
    const initial = seller.StoreName ? seller.StoreName.charAt(0).toUpperCase() : 'S';
    const rating = parseFloat(seller.Rating) || 0;

    html += `
      <div class="seller-badge" data-seller-id="${seller.SellerID}">
        <i class="fas fa-store" style="color: ${color}; font-size: 1.8rem;"></i>
        <div class="info">
          <strong>${seller.StoreName || 'VEXORA Store'}</strong>
          <span>⭐ ${rating.toFixed(1)} · ${seller.ProductsCount || 0} منتج</span>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;

  // Add click listeners
  container.querySelectorAll('.seller-badge').forEach(badge => {
    badge.addEventListener('click', function() {
      const sellerId = this.dataset.sellerId;
      if (sellerId) {
        window.location.href = `pages/seller-store.html?id=${sellerId}`;
      }
    });
  });
}

// =============================================
//  INTERACTION HANDLERS
// =============================================

/**
 * Handle add to cart
 */
async function handleAddToCart(productId, button) {
  const user = getCurrentUser();

  if (!user) {
    // Redirect to login if not authenticated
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

/**
 * Handle toggle favorite
 */
async function handleToggleFavorite(productId, button) {
  const user = getCurrentUser();

  if (!user) {
    if (confirm('يرجى تسجيل الدخول لإضافة المنتجات إلى المفضلة.')) {
      window.location.href = 'login.html';
    }
    return;
  }

  const icon = button.querySelector('i');
  const isCurrentlyFavorite = icon.classList.contains('fas');

  try {
    const result = await toggleFavorite(user.userId, productId);

    if (result.success) {
      if (result.isFavorite) {
        icon.classList.remove('far');
        icon.classList.add('fas');
        button.style.color = 'var(--error, #EF4444)';
        button.style.background = '#fee2e2';
      } else {
        icon.classList.remove('fas');
        icon.classList.add('far');
        button.style.color = 'var(--text-secondary)';
        button.style.background = 'white';
      }
    }
  } catch (error) {
    console.error('Toggle favorite error:', error);
    showError('حدث خطأ في تحديث المفضلة.');
  }
}

/**
 * Handle hero search
 */
function handleHeroSearch(e) {
  e.preventDefault();

  const query = home.heroSearchInput ? home.heroSearchInput.value.trim() : '';
  if (query) {
    window.location.href = `pages/products.html?search=${encodeURIComponent(query)}`;
  }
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
      updateCartBadge(count);
    }
  } catch (error) {
    console.warn('Could not update cart count:', error);
  }
}

/**
 * Update cart badge in header
 */
function updateCartBadge(count) {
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

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show/hide loading state
 */
function showLoading(isLoading) {
  const overlay = home.loadingOverlay;
  if (overlay) {
    overlay.style.display = isLoading ? 'flex' : 'none';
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
 * Format price with thousands separator
 */
function formatPrice(price) {
  if (isNaN(price)) return '0';
  return Math.round(price).toLocaleString('ar-EG');
}

/**
 * Get default categories (fallback)
 */
function getDefaultCategories() {
  return [
    { CategoryID: 'cat_1', Name: 'إلكترونيات' },
    { CategoryID: 'cat_2', Name: 'أزياء' },
    { CategoryID: 'cat_3', Name: 'منزل ومطبخ' },
    { CategoryID: 'cat_4', Name: 'كتب وقرطاسية' },
    { CategoryID: 'cat_5', Name: 'أطفال وألعاب' },
    { CategoryID: 'cat_6', Name: 'رياضة ورحلات' },
    { CategoryID: 'cat_7', Name: 'سيارات وملحقاتها' },
    { CategoryID: 'cat_8', Name: 'مجوهرات وساعات' },
  ];
}

// =============================================
//  EVENT LISTENERS SETUP
// =============================================

/**
 * Setup all event listeners
 */
function setupEventListeners() {
  // Hero search
  if (home.heroSearchForm) {
    home.heroSearchForm.addEventListener('submit', handleHeroSearch);
  }

  // Listen for cart updates from other tabs/windows
  window.addEventListener('storage', function(e) {
    if (e.key === 'vexora_session') {
      updateCartCount();
    }
  });
}

/**
 * Get current user from session (from auth.js)
 */
function getCurrentUser() {
  if (window.VexoraAuth && typeof window.VexoraAuth.getCurrentUser === 'function') {
    return window.VexoraAuth.getCurrentUser();
  }
  // Fallback: try to read from localStorage directly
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
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize homepage
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHome);
} else {
  initHome();
}

// Expose public functions
window.VexoraHome = {
  initHome,
  loadCategories,
  loadFlashDeals,
  loadRecommendedProducts,
  loadNewArrivals,
  loadTopSellers,
  renderCategories,
  renderProducts,
  renderFlashDeals,
  renderRecommendedProducts,
  renderNewArrivals,
  renderTopSellers,
  handleAddToCart,
  handleToggleFavorite,
  updateCartCount,
};