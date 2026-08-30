/**
 * VEXORA — Admin Orders Management Logic
 * Handles listing all orders, searching, filtering by status, viewing order details,
 * and updating order status for admin.
 */

// =============================================
//  DOM References
// =============================================
const adminOrders = {
  // Orders table
  ordersTableBody: document.getElementById('ordersTableBody'),
  loadingSpinner: document.getElementById('loadingSpinner'),
  emptyState: document.getElementById('emptyState'),

  // Search and filters
  searchInput: document.getElementById('searchInput'),
  searchBtn: document.getElementById('searchBtn'),
  filterStatus: document.getElementById('filterStatus'),

  // Order data
  ordersList: [],
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize admin orders page
 */
async function initAdminOrders() {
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

    // Load orders
    await loadOrders();

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing admin orders:', error);
    showError('حدث خطأ في تحميل الطلبات. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load all orders (admin view)
 */
async function loadOrders() {
  try {
    const result = await adminGetAllOrders();

    if (result.success && result.data) {
      // Sort by createdAt (newest first)
      adminOrders.ordersList = result.data.sort((a, b) => {
        return new Date(b.CreatedAt) - new Date(a.CreatedAt);
      });
      renderOrders(adminOrders.ordersList);
    } else {
      adminOrders.ordersList = [];
      renderOrders([]);
      if (result.message) {
        showError(result.message);
      }
    }
  } catch (error) {
    console.error('Error loading orders:', error);
    throw error;
  }
}

// =============================================
//  RENDER FUNCTIONS
// =============================================

/**
 * Render orders table
 */
function renderOrders(orders) {
  const tbody = adminOrders.ordersTableBody;
  const empty = adminOrders.emptyState;

  if (!tbody) return;

  if (orders.length === 0) {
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
  orders.forEach(order => {
    const statusText = getStatusText(order.Status);
    const statusClass = getStatusClass(order.Status);
    const totalAmount = parseFloat(order.TotalAmount) || 0;
    const itemCount = order.items ? order.items.length : 0;
    const customerName = order.CustomerName || order.buyer?.FullName || 'عميل';
    const sellerName = order.items && order.items.length > 0 ? order.items[0].sellerName || '—' : '—';

    html += `
      <tr data-order-id="${order.OrderID}">
        <td><strong>#${order.OrderID}</strong></td>
        <td>${customerName}</td>
        <td>${sellerName}</td>
        <td>${itemCount}</td>
        <td>${formatPrice(totalAmount)} EGP</td>
        <td><span class="status-badge status-${statusClass}">${statusText}</span></td>
        <td>${formatDate(order.CreatedAt)}</td>
        <td>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button class="action-btn view-btn" data-order-id="${order.OrderID}">
              <i class="fas fa-eye"></i>
            </button>
            ${order.Status !== 'CANCELLED' && order.Status !== 'DELIVERED' ? `
              <button class="action-btn status-btn" data-order-id="${order.OrderID}" data-status="${order.Status}">
                <i class="fas fa-edit"></i>
              </button>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  });

  tbody.innerHTML = html;

  // Add event listeners
  tbody.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const orderId = this.dataset.orderId;
      window.location.href = `../../pages/order-details.html?id=${orderId}`;
    });
  });

  tbody.querySelectorAll('.status-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const orderId = this.dataset.orderId;
      const currentStatus = this.dataset.status;
      showStatusUpdateModal(orderId, currentStatus);
    });
  });

  // Click on row to view order details
  tbody.querySelectorAll('tr').forEach(row => {
    row.addEventListener('click', function() {
      const orderId = this.dataset.orderId;
      if (orderId) {
        window.location.href = `../../pages/order-details.html?id=${orderId}`;
      }
    });
  });
}

// =============================================
//  STATUS UPDATE MODAL
// =============================================

/**
 * Show status update modal
 */
function showStatusUpdateModal(orderId, currentStatus) {
  // Create modal
  const modal = document.createElement('div');
  modal.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0,0,0,0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10000;
    animation: fadeIn 0.3s ease;
    padding: 20px;
  `;

  const statusOptions = [
    { value: 'PENDING', label: 'قيد المعالجة' },
    { value: 'SHIPPED', label: 'تم الشحن' },
    { value: 'DELIVERED', label: 'تم التوصيل' },
    { value: 'CANCELLED', label: 'ملغاة' },
  ];

  let optionsHtml = '';
  statusOptions.forEach(option => {
    const selected = option.value === currentStatus ? 'selected' : '';
    optionsHtml += `
      <option value="${option.value}" ${selected}>${option.label}</option>
    `;
  });

  modal.innerHTML = `
    <div style="
      background: var(--card-bg);
      border-radius: var(--radius);
      padding: 32px;
      max-width: 400px;
      width: 100%;
      box-shadow: var(--shadow-lg);
    ">
      <h3 style="font-weight: 800; font-size: 1.2rem; margin-bottom: 16px;">
        <i class="fas fa-edit" style="color: var(--primary);"></i>
        تحديث حالة الطلب
      </h3>
      <p style="color: var(--text-secondary); margin-bottom: 16px;">
        الطلب #${orderId}
      </p>
      <div style="margin-bottom: 20px;">
        <label style="display: block; font-weight: 600; font-size: 0.9rem; margin-bottom: 6px; color: var(--text-secondary);">
          الحالة الجديدة
        </label>
        <select id="statusSelect" style="
          width: 100%;
          padding: 12px 16px;
          background: var(--bg);
          border: 1.5px solid transparent;
          border-radius: 14px;
          font-size: 1rem;
          font-family: var(--font);
          color: var(--text-main);
          outline: none;
          transition: border var(--transition);
        ">
          ${optionsHtml}
        </select>
      </div>
      <div style="display: flex; gap: 12px;">
        <button id="updateStatusBtn" style="
          flex: 1;
          background: var(--primary);
          color: white;
          border: none;
          padding: 12px;
          border-radius: 60px;
          font-weight: 700;
          cursor: pointer;
          font-family: var(--font);
          transition: background var(--transition);
        ">
          <i class="fas fa-save"></i> تحديث
        </button>
        <button id="cancelModalBtn" style="
          flex: 1;
          background: transparent;
          border: 1.5px solid var(--text-secondary);
          color: var(--text-secondary);
          padding: 12px;
          border-radius: 60px;
          font-weight: 700;
          cursor: pointer;
          font-family: var(--font);
          transition: all var(--transition);
        ">
          إلغاء
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  // Close on backdrop click
  modal.addEventListener('click', function(e) {
    if (e.target === this) {
      this.remove();
    }
  });

  // Cancel button
  modal.querySelector('#cancelModalBtn').addEventListener('click', function() {
    modal.remove();
  });

  // Update button
  modal.querySelector('#updateStatusBtn').addEventListener('click', async function() {
    const newStatus = modal.querySelector('#statusSelect').value;
    await handleUpdateStatus(orderId, newStatus, modal);
  });
}

/**
 * Handle update order status
 */
async function handleUpdateStatus(orderId, newStatus, modal) {
  try {
    const result = await updateOrderStatus(orderId, newStatus);

    if (result.success) {
      showSuccess('تم تحديث حالة الطلب بنجاح.');
      if (modal) modal.remove();
      // Reload orders
      await loadOrders();
    } else {
      showError(result.message || 'فشل تحديث حالة الطلب.');
    }
  } catch (error) {
    console.error('Error updating order status:', error);
    showError('حدث خطأ في تحديث حالة الطلب.');
  }
}

// =============================================
//  SEARCH AND FILTER
// =============================================

/**
 * Handle search and filter
 */
function handleSearch() {
  const query = adminOrders.searchInput ? adminOrders.searchInput.value.trim().toLowerCase() : '';
  const statusFilter = adminOrders.filterStatus ? adminOrders.filterStatus.value : 'all';

  let filtered = adminOrders.ordersList;

  // Apply search filter
  if (query) {
    filtered = filtered.filter(o =>
      (o.OrderID && o.OrderID.toLowerCase().includes(query)) ||
      (o.CustomerName && o.CustomerName.toLowerCase().includes(query)) ||
      (o.CustomerPhone && o.CustomerPhone.includes(query))
    );
  }

  // Apply status filter
  if (statusFilter !== 'all') {
    filtered = filtered.filter(o => {
      const status = o.Status ? o.Status.toUpperCase() : 'PENDING';
      return status === statusFilter.toUpperCase();
    });
  }

  renderOrders(filtered);
}

/**
 * Reset search and filters
 */
function resetFilters() {
  if (adminOrders.searchInput) {
    adminOrders.searchInput.value = '';
  }
  if (adminOrders.filterStatus) {
    adminOrders.filterStatus.value = 'all';
  }
  renderOrders(adminOrders.ordersList);
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show loading state
 */
function showLoading(isLoading) {
  const spinner = adminOrders.loadingSpinner;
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
      navItems.forEach(i => i.classList.remove('active'));
      this.classList.add('active');

      const text = this.textContent.trim();
      if (text.includes('نظرة عامة')) {
        window.location.href = 'dashboard.html';
      } else if (text.includes('المنتجات')) {
        window.location.href = 'products.html';
      } else if (text.includes('البائعون')) {
        window.location.href = 'sellers.html';
      } else if (text.includes('المشترون')) {
        window.location.href = 'buyers.html';
      } else if (text.includes('الطلبات')) {
        // Already on orders page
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
  if (adminOrders.searchBtn) {
    adminOrders.searchBtn.addEventListener('click', handleSearch);
  }
  if (adminOrders.searchInput) {
    adminOrders.searchInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSearch();
      }
    });
  }

  // Filter
  if (adminOrders.filterStatus) {
    adminOrders.filterStatus.addEventListener('change', handleSearch);
  }

  // Sidebar navigation
  setupSidebarNavigation();
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize admin orders page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminOrders);
} else {
  initAdminOrders();
}

// Expose public functions
window.VexoraAdminOrders = {
  initAdminOrders,
  loadOrders,
  renderOrders,
  handleSearch,
  handleUpdateStatus,
  resetFilters,
};