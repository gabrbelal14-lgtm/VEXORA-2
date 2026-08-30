/**
 * VEXORA — Admin Product Management Logic
 * Handles listing, searching, filtering, adding, editing, and deleting products for admin.
 */

// =============================================
//  DOM References
// =============================================
const adminProducts = {
  // Products table
  productsTableBody: document.getElementById('productsTableBody'),
  loadingSpinner: document.getElementById('loadingSpinner'),
  emptyState: document.getElementById('emptyState'),

  // Search and filters
  searchInput: document.getElementById('searchInput'),
  searchBtn: document.getElementById('searchBtn'),
  filterStatus: document.getElementById('filterStatus'),
  filterCategory: document.getElementById('filterCategory'),

  // Add product button
  addProductBtn: document.getElementById('addProductBtn'),

  // Product data
  productsList: [],
  categoriesList: [],
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize admin products page
 */
async function initAdminProducts() {
  try {
    // Check if user is authenticated and is an admin
    const user = getCurrentUser();

    if (!user) {
      window.location.href = '../../login.html';
      return;
    }

    if (user.role !== 'ADMIN') {
      window.location.href = '../../index.html';
      return;
    }

    // Show loading
    showLoading(true);

    // Load categories for filter
    await loadCategories();

    // Load products
    await loadProducts();

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing admin products:', error);
    showError('حدث خطأ في تحميل المنتجات. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load categories for filter dropdown
 */
async function loadCategories() {
  try {
    const result = await getCategories();

    if (result.success && result.data) {
      adminProducts.categoriesList = result.data;

      const select = adminProducts.filterCategory;
      if (!select) return;

      // Clear existing options except first
      while (select.options.length > 1) {
        select.remove(1);
      }

      // Add categories
      result.data.forEach(category => {
        const option = document.createElement('option');
        option.value = category.CategoryID;
        option.textContent = category.Name;
        select.appendChild(option);
      });
    }
  } catch (error) {
    console.warn('Error loading categories:', error);
  }
}

/**
 * Load all products (admin view)
 */
async function loadProducts() {
  try {
    const result = await getProducts('', 1, 1000);

    if (result.success && result.data) {
      adminProducts.productsList = result.data;
      renderProducts(adminProducts.productsList);
    } else {
      adminProducts.productsList = [];
      renderProducts([]);
      if (result.message) {
        showError(result.message);
      }
    }
  } catch (error) {
    console.error('Error loading products:', error);
    throw error;
  }
}

// =============================================
//  RENDER FUNCTIONS
// =============================================

/**
 * Render products table
 */
function renderProducts(products) {
  const tbody = adminProducts.productsTableBody;
  const empty = adminProducts.emptyState;

  if (!tbody) return;

  if (products.length === 0) {
    if (empty) {
      empty.style.display = 'block';
    }
    tbody.innerHTML = '';
    return;
  }

  if (empty) {
    empty.style.display = 'none';
  }

  let html = '';
  products.forEach(product => {
    const statusText = getStatusText(product.Status);
    const statusClass = getStatusClass(product.Status);
    const price = parseFloat(product.Price) || 0;
    const stock = parseInt(product.Stock) || 0;
    const sellerName = product.sellerName || 'غير معروف';

    html += `
      <tr data-product-id="${product.ProductID}">
        <td>
          <div class="product-cell">
            <div class="icon">
              <i class="fas fa-box"></i>
            </div>
            <div>
              <strong>${product.Title || 'منتج'}</strong>
              <div class="product-sku">SKU: ${product.ProductID || 'N/A'}</div>
            </div>
          </div>
        </td>
        <td>${sellerName}</td>
        <td>${formatPrice(price)} EGP</td>
        <td>${stock}</td>
        <td><span class="status-badge status-${statusClass}">${statusText}</span></td>
        <td>
          <button class="action-btn edit-btn" data-product-id="${product.ProductID}">
            <i class="fas fa-edit"></i>
          </button>
          <button class="action-btn danger delete-btn" data-product-id="${product.ProductID}">
            <i class="fas fa-trash-alt"></i>
          </button>
        </td>
      </tr>
    `;
  });

  tbody.innerHTML = html;

  // Add event listeners
  tbody.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const productId = this.dataset.productId;
      window.location.href = `edit-product.html?id=${productId}`;
    });
  });

  tbody.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const productId = this.dataset.productId;
      handleDeleteProduct(productId);
    });
  });

  // Click on row to view product details
  tbody.querySelectorAll('tr').forEach(row => {
    row.addEventListener('click', function() {
      const productId = this.dataset.productId;
      if (productId) {
        window.location.href = `../../pages/product-details.html?id=${productId}`;
      }
    });
  });
}

// =============================================
//  INTERACTION HANDLERS
// =============================================

/**
 * Handle delete product
 */
async function handleDeleteProduct(productId) {
  if (!confirm('هل أنت متأكد من حذف هذا المنتج؟ لا يمكن التراجع عن هذا الإجراء.')) {
    return;
  }

  try {
    const result = await deleteProduct(productId, '');

    if (result.success) {
      showSuccess('تم حذف المنتج بنجاح.');
      // Reload products
      await loadProducts();
    } else {
      showError(result.message || 'فشل حذف المنتج.');
    }
  } catch (error) {
    console.error('Error deleting product:', error);
    showError('حدث خطأ في حذف المنتج.');
  }
}

/**
 * Handle search and filter
 */
function handleSearch() {
  const query = adminProducts.searchInput ? adminProducts.searchInput.value.trim().toLowerCase() : '';
  const statusFilter = adminProducts.filterStatus ? adminProducts.filterStatus.value : 'all';
  const categoryFilter = adminProducts.filterCategory ? adminProducts.filterCategory.value : 'all';

  let filtered = adminProducts.productsList;

  // Apply search filter
  if (query) {
    filtered = filtered.filter(p =>
      (p.Title && p.Title.toLowerCase().includes(query)) ||
      (p.Description && p.Description.toLowerCase().includes(query)) ||
      (p.ProductID && p.ProductID.toLowerCase().includes(query))
    );
  }

  // Apply status filter
  if (statusFilter !== 'all') {
    filtered = filtered.filter(p => {
      const status = p.Status ? p.Status.toUpperCase() : 'ACTIVE';
      return status === statusFilter.toUpperCase();
    });
  }

  // Apply category filter
  if (categoryFilter !== 'all') {
    filtered = filtered.filter(p => p.CategoryID === categoryFilter);
  }

  renderProducts(filtered);
}

/**
 * Reset search and filters
 */
function resetFilters() {
  if (adminProducts.searchInput) {
    adminProducts.searchInput.value = '';
  }
  if (adminProducts.filterStatus) {
    adminProducts.filterStatus.value = 'all';
  }
  if (adminProducts.filterCategory) {
    adminProducts.filterCategory.value = 'all';
  }
  renderProducts(adminProducts.productsList);
}

/**
 * Handle add product
 */
function handleAddProduct() {
  window.location.href = 'add-product.html';
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show loading state
 */
function showLoading(isLoading) {
  const spinner = adminProducts.loadingSpinner;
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
 * Get status display text
 */
function getStatusText(status) {
  const statusMap = {
    'ACTIVE': 'نشط',
    'PENDING': 'قيد المراجعة',
    'INACTIVE': 'غير نشط',
    'REJECTED': 'مرفوض',
  };
  return statusMap[status && status.toUpperCase()] || status || 'نشط';
}

/**
 * Get status CSS class
 */
function getStatusClass(status) {
  const statusMap = {
    'ACTIVE': 'active',
    'PENDING': 'pending',
    'INACTIVE': 'inactive',
    'REJECTED': 'inactive',
  };
  return statusMap[status && status.toUpperCase()] || 'active';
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
//  SIDEBAR NAVIGATION
// =============================================

/**
 * Setup sidebar navigation
 */
function setupSidebarNavigation() {
  const navItems = document.querySelectorAll('.sidebar ul li');

  navItems.forEach(item => {
    item.addEventListener('click', function() {
      navItems.forEach(i => i.classList.remove('active'));
      this.classList.add('active');

      const text = this.textContent.trim();
      if (text.includes('نظرة عامة')) {
        window.location.href = 'dashboard.html';
      } else if (text.includes('المنتجات')) {
        // Already on products page
      } else if (text.includes('البائعون')) {
        window.location.href = 'sellers.html';
      } else if (text.includes('المشترون')) {
        window.location.href = 'buyers.html';
      } else if (text.includes('الطلبات')) {
        window.location.href = 'orders.html';
      } else if (text.includes('التصنيفات')) {
        window.location.href = 'categories.html';
      } else if (text.includes('المراجعات')) {
        window.location.href = 'reviews.html';
      } else if (text.includes('الإشعارات')) {
        window.location.href = 'notifications.html';
      } else if (text.includes('الإعدادات')) {
        window.location.href = 'settings.html';
      } else if (text.includes('خروج')) {
        handleLogout();
      }
    });
  });
}

/**
 * Handle logout
 */
function handleLogout() {
  if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
    localStorage.removeItem('vexora_session');
    window.location.href = '../../login.html';
  }
}

// =============================================
//  EVENT LISTENERS SETUP
// =============================================

/**
 * Setup all event listeners
 */
function setupEventListeners() {
  // Search
  if (adminProducts.searchBtn) {
    adminProducts.searchBtn.addEventListener('click', handleSearch);
  }
  if (adminProducts.searchInput) {
    adminProducts.searchInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSearch();
      }
    });
  }

  // Filters
  if (adminProducts.filterStatus) {
    adminProducts.filterStatus.addEventListener('change', handleSearch);
  }
  if (adminProducts.filterCategory) {
    adminProducts.filterCategory.addEventListener('change', handleSearch);
  }

  // Add product
  if (adminProducts.addProductBtn) {
    adminProducts.addProductBtn.addEventListener('click', handleAddProduct);
  }

  // Sidebar navigation
  setupSidebarNavigation();
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize admin products page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminProducts);
} else {
  initAdminProducts();
}

// Expose public functions
window.VexoraAdminProducts = {
  initAdminProducts,
  loadProducts,
  renderProducts,
  handleDeleteProduct,
  handleSearch,
  resetFilters,
};