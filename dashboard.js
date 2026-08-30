/**
 * VEXORA — Admin Dashboard Logic
 * Handles admin dashboard functionality including:
 * - Loading statistics
 * - Sales overview
 * - Recent orders
 * - Seller approval management
 * - User management overview
 */

// =============================================
//  DOM References
// =============================================
const adminDashboard = {
  // Stats
  totalProducts: document.getElementById('totalProducts'),
  totalSellers: document.getElementById('totalSellers'),
  totalBuyers: document.getElementById('totalBuyers'),
  totalOrders: document.getElementById('totalOrders'),
  totalSales: document.getElementById('totalSales'),

  // Chart
  salesChartContainer: document.getElementById('salesChartContainer'),

  // Recent orders table
  recentOrdersBody: document.getElementById('recentOrdersBody'),

  // Pending sellers table
  pendingSellersBody: document.getElementById('pendingSellersBody'),

  // Loading states
  loadingSpinner: document.getElementById('loadingSpinner'),

  // Data
  stats: {
    totalProducts: 0,
    totalSellers: 0,
    totalBuyers: 0,
    totalOrders: 0,
    totalSales: 0,
  },
  recentOrders: [],
  pendingSellers: [],
  weeklySales: [],
  allOrders: [],
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize admin dashboard
 */
async function initAdminDashboard() {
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

    // Load dashboard data
    await loadDashboardData();

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing admin dashboard:', error);
    showError('حدث خطأ في تحميل لوحة التحكم. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load all dashboard data
 */
async function loadDashboardData() {
  try {
    // Load all data in parallel
    const [productsResult, sellersResult, buyersResult, ordersResult] = await Promise.all([
      loadAllProducts(),
      loadAllSellers(),
      loadAllBuyers(),
      loadAllOrders(),
    ]);

    // Calculate statistics
    calculateStats(productsResult, sellersResult, buyersResult, ordersResult);

    // Render dashboard
    renderStats();
    renderRecentOrders();
    renderPendingSellers();
    renderSalesChart();

  } catch (error) {
    console.error('Error loading dashboard data:', error);
    throw error;
  }
}

/**
 * Load all products (admin view)
 */
async function loadAllProducts() {
  try {
    const result = await getProducts('', 1, 1000);
    if (result.success && result.data) {
      return result.data;
    }
    return [];
  } catch (error) {
    console.warn('Error loading products:', error);
    return [];
  }
}

/**
 * Load all sellers
 */
async function loadAllSellers() {
  try {
    const result = await getSellers();
    if (result.success && result.data) {
      return result.data;
    }
    return [];
  } catch (error) {
    console.warn('Error loading sellers:', error);
    return [];
  }
}

/**
 * Load all buyers
 */
async function loadAllBuyers() {
  try {
    const result = await adminGetAllUsers();
    if (result.success && result.data) {
      return result.data.filter(u => u.Role === 'BUYER');
    }
    return [];
  } catch (error) {
    console.warn('Error loading buyers:', error);
    return [];
  }
}

/**
 * Load all orders (admin view)
 */
async function loadAllOrders() {
  try {
    const result = await adminGetAllOrders();
    if (result.success && result.data) {
      adminDashboard.allOrders = result.data;
      return result.data;
    }
    return [];
  } catch (error) {
    console.warn('Error loading orders:', error);
    return [];
  }
}

// =============================================
//  STATISTICS CALCULATION
// =============================================

/**
 * Calculate dashboard statistics
 */
function calculateStats(products, sellers, buyers, orders) {
  // Total products
  adminDashboard.stats.totalProducts = products ? products.length : 0;

  // Total sellers (approved only)
  if (sellers) {
    adminDashboard.stats.totalSellers = sellers.filter(s =>
      s.Status === 'APPROVED' || s.Status === 'ACTIVE'
    ).length;
  }

  // Total buyers
  adminDashboard.stats.totalBuyers = buyers ? buyers.length : 0;

  // Orders statistics
  if (orders && orders.length > 0) {
    adminDashboard.stats.totalOrders = orders.length;
    adminDashboard.stats.totalSales = orders.reduce((sum, o) => sum + (parseFloat(o.TotalAmount) || 0), 0);

    // Prepare recent orders (last 5)
    adminDashboard.recentOrders = orders
      .sort((a, b) => new Date(b.CreatedAt) - new Date(a.CreatedAt))
      .slice(0, 5);

    // Prepare weekly sales data
    adminDashboard.weeklySales = calculateWeeklySales(orders);
  } else {
    adminDashboard.stats.totalOrders = 0;
    adminDashboard.stats.totalSales = 0;
    adminDashboard.recentOrders = [];
    adminDashboard.weeklySales = getDefaultWeeklySales();
  }

  // Pending sellers
  if (sellers) {
    adminDashboard.pendingSellers = sellers.filter(s =>
      s.Status === 'PENDING' || !s.Status || s.Status === ''
    );
  }
}

/**
 * Calculate weekly sales
 */
function calculateWeeklySales(orders) {
  const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const weeklyData = days.map(day => ({ day, sales: 0 }));

  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());

  orders.forEach(order => {
    const orderDate = new Date(order.CreatedAt);
    if (orderDate >= weekStart) {
      const dayIndex = orderDate.getDay();
      weeklyData[dayIndex].sales += parseFloat(order.TotalAmount) || 0;
    }
  });

  return weeklyData;
}

/**
 * Get default weekly sales (empty)
 */
function getDefaultWeeklySales() {
  return ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'].map(day => ({
    day,
    sales: 0,
  }));
}

// =============================================
//  RENDER FUNCTIONS
// =============================================

/**
 * Render statistics cards
 */
function renderStats() {
  if (adminDashboard.totalProducts) {
    adminDashboard.totalProducts.textContent = adminDashboard.stats.totalProducts.toLocaleString();
  }
  if (adminDashboard.totalSellers) {
    adminDashboard.totalSellers.textContent = adminDashboard.stats.totalSellers.toLocaleString();
  }
  if (adminDashboard.totalBuyers) {
    adminDashboard.totalBuyers.textContent = adminDashboard.stats.totalBuyers.toLocaleString();
  }
  if (adminDashboard.totalOrders) {
    adminDashboard.totalOrders.textContent = adminDashboard.stats.totalOrders.toLocaleString();
  }
  if (adminDashboard.totalSales) {
    adminDashboard.totalSales.textContent = formatPrice(adminDashboard.stats.totalSales) + ' EGP';
  }
}

/**
 * Render recent orders table
 */
function renderRecentOrders() {
  const tbody = adminDashboard.recentOrdersBody;
  if (!tbody) return;

  if (adminDashboard.recentOrders.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; color: var(--text-secondary); padding: 20px;">
          لا توجد طلبات حديثة.
        </td>
      </tr>
    `;
    return;
  }

  let html = '';
  adminDashboard.recentOrders.forEach(order => {
    const statusText = getStatusText(order.Status);
    const statusClass = getStatusClass(order.Status);
    const customerName = order.CustomerName || order.buyer?.FullName || 'عميل';

    html += `
      <tr>
        <td><strong>#${order.OrderID}</strong></td>
        <td>${customerName}</td>
        <td>${order.items ? order.items.length : 0} منتج</td>
        <td>${formatPrice(parseFloat(order.TotalAmount) || 0)} EGP</td>
        <td><span class="status-badge status-${statusClass}">${statusText}</span></td>
      </tr>
    `;
  });

  tbody.innerHTML = html;
}

/**
 * Render pending sellers table
 */
function renderPendingSellers() {
  const tbody = adminDashboard.pendingSellersBody;
  if (!tbody) return;

  if (adminDashboard.pendingSellers.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align: center; color: var(--text-secondary); padding: 20px;">
          لا يوجد بائعون بانتظار الموافقة.
        </td>
      </tr>
    `;
    return;
  }

  let html = '';
  adminDashboard.pendingSellers.forEach(seller => {
    const storeName = seller.StoreName || 'متجر بدون اسم';
    const email = seller.Email || seller.UserID || '';
    const createdAt = formatDate(seller.CreatedAt);

    html += `
      <tr data-seller-id="${seller.SellerID}">
        <td><strong>${storeName}</strong></td>
        <td>${email}</td>
        <td>${createdAt}</td>
        <td>
          <button class="action-btn approve-btn" data-seller-id="${seller.SellerID}" style="color: var(--success);">
            <i class="fas fa-check"></i> موافقة
          </button>
          <button class="action-btn reject-btn" data-seller-id="${seller.SellerID}" style="color: var(--error);">
            <i class="fas fa-times"></i> رفض
          </button>
        </td>
      </tr>
    `;
  });

  tbody.innerHTML = html;

  // Add event listeners
  tbody.querySelectorAll('.approve-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const sellerId = this.dataset.sellerId;
      handleApproveSeller(sellerId);
    });
  });

  tbody.querySelectorAll('.reject-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const sellerId = this.dataset.sellerId;
      handleRejectSeller(sellerId);
    });
  });
}

/**
 * Render sales chart
 */
function renderSalesChart() {
  const container = adminDashboard.salesChartContainer;
  if (!container) return;

  const maxSales = Math.max(...adminDashboard.weeklySales.map(d => d.sales), 1);

  let html = '';
  adminDashboard.weeklySales.forEach(data => {
    const height = (data.sales / maxSales) * 100;
    html += `
      <div style="display: flex; flex-direction: column; align-items: center; gap: 4px; height: 100%;">
        <div class="chart-bar" style="height: ${Math.max(height, 5)}px;"></div>
        <span style="font-size: 0.7rem; color: var(--text-secondary);">${data.day}</span>
      </div>
    `;
  });

  container.innerHTML = html;
}

// =============================================
//  INTERACTION HANDLERS
// =============================================

/**
 * Handle approve seller
 */
async function handleApproveSeller(sellerId) {
  if (!confirm('هل أنت متأكد من الموافقة على هذا البائع؟')) {
    return;
  }

  try {
    const result = await adminApproveSeller(sellerId, 'APPROVED');

    if (result.success) {
      showSuccess('تمت الموافقة على البائع بنجاح.');
      // Reload dashboard data
      await loadDashboardData();
    } else {
      showError(result.message || 'فشل الموافقة على البائع.');
    }
  } catch (error) {
    console.error('Error approving seller:', error);
    showError('حدث خطأ في الموافقة على البائع.');
  }
}

/**
 * Handle reject seller
 */
async function handleRejectSeller(sellerId) {
  if (!confirm('هل أنت متأكد من رفض هذا البائع؟')) {
    return;
  }

  try {
    const result = await adminApproveSeller(sellerId, 'REJECTED');

    if (result.success) {
      showSuccess('تم رفض البائع بنجاح.');
      // Reload dashboard data
      await loadDashboardData();
    } else {
      showError(result.message || 'فشل رفض البائع.');
    }
  } catch (error) {
    console.error('Error rejecting seller:', error);
    showError('حدث خطأ في رفض البائع.');
  }
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show loading state
 */
function showLoading(isLoading) {
  const spinner = adminDashboard.loadingSpinner;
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
 * Format date
 */
function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Get status display text
 */
function getStatusText(status) {
  const statusMap = {
    'PENDING': 'قيد المعالجة',
    'SHIPPED': 'تم الشحن',
    'DELIVERED': 'مكتمل',
    'CANCELLED': 'ملغاة',
  };
  return statusMap[status && status.toUpperCase()] || status || 'غير معروف';
}

/**
 * Get status CSS class
 */
function getStatusClass(status) {
  const statusMap = {
    'PENDING': 'pending',
    'SHIPPED': 'shipped',
    'DELIVERED': 'delivered',
    'CANCELLED': 'cancelled',
  };
  return statusMap[status && status.toUpperCase()] || 'pending';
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
      // Remove active class from all items
      navItems.forEach(i => i.classList.remove('active'));

      // Add active class to clicked item
      this.classList.add('active');

      // Handle navigation
      const text = this.textContent.trim();
      if (text.includes('نظرة عامة')) {
        // Already on dashboard
      } else if (text.includes('المنتجات')) {
        window.location.href = 'products.html';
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
  // Sidebar navigation
  setupSidebarNavigation();

  // Auto-refresh data every 60 seconds (optional)
  // setInterval(() => {
  //   if (document.hidden) return;
  //   loadDashboardData();
  // }, 60000);
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize admin dashboard
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminDashboard);
} else {
  initAdminDashboard();
}

// Expose public functions
window.VexoraAdminDashboard = {
  initAdminDashboard,
  loadDashboardData,
  renderStats,
  renderRecentOrders,
  renderPendingSellers,
  renderSalesChart,
  handleApproveSeller,
  handleRejectSeller,
};