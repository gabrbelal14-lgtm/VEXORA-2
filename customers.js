/**
 * VEXORA — Seller Customers Management Logic
 * Handles loading customers, searching, and viewing customer details for sellers.
 */

// =============================================
//  DOM References
// =============================================
const sellerCustomers = {
  // Customers table
  customersTableBody: document.getElementById('customersTableBody'),
  loadingSpinner: document.getElementById('loadingSpinner'),
  emptyState: document.getElementById('emptyState'),

  // Search
  searchInput: document.getElementById('searchInput'),
  searchBtn: document.getElementById('searchBtn'),

  // Customer data
  customersList: [],
  sellerId: null,
  ordersList: [],
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize seller customers page
 */
async function initSellerCustomers() {
  try {
    // Check if user is authenticated and is a seller
    const user = getCurrentUser();

    if (!user) {
      window.location.href = '../../login.html';
      return;
    }

    if (user.role !== 'SELLER') {
      window.location.href = '../../index.html';
      return;
    }

    // Show loading
    showLoading(true);

    // Get seller ID
    const sellerResult = await getSellerStoreByUser(user.userId);
    if (!sellerResult.success || !sellerResult.data) {
      showError('لم يتم العثور على متجر لهذا البائع.');
      return;
    }

    sellerCustomers.sellerId = sellerResult.data.SellerID;

    // Load customers
    await loadCustomers();

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing seller customers:', error);
    showError('حدث خطأ في تحميل العملاء. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load customers for seller
 */
async function loadCustomers() {
  try {
    // First, get all orders for this seller
    const user = getCurrentUser();
    const ordersResult = await getOrders(user.userId, 'SELLER', sellerCustomers.sellerId);

    if (!ordersResult.success || !ordersResult.data) {
      sellerCustomers.customersList = [];
      renderCustomers([]);
      return;
    }

    sellerCustomers.ordersList = ordersResult.data;

    // Extract unique customers from orders
    const customerMap = new Map();

    ordersResult.data.forEach(order => {
      const customerKey = order.CustomerPhone || order.CustomerName || order.BuyerID;

      if (!customerMap.has(customerKey)) {
        customerMap.set(customerKey, {
          customerId: order.BuyerID || `CUST_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          name: order.CustomerName || 'عميل',
          phone: order.CustomerPhone || '',
          email: order.CustomerEmail || '',
          address: order.CustomerAddress || '',
          totalOrders: 0,
          totalSpent: 0,
          lastOrderDate: order.CreatedAt,
          firstOrderDate: order.CreatedAt,
          orders: [],
        });
      }

      const customer = customerMap.get(customerKey);
      customer.totalOrders += 1;
      customer.totalSpent += parseFloat(order.TotalAmount) || 0;
      customer.orders.push(order);

      // Update last order date if newer
      if (new Date(order.CreatedAt) > new Date(customer.lastOrderDate)) {
        customer.lastOrderDate = order.CreatedAt;
      }

      // Update first order date if older
      if (new Date(order.CreatedAt) < new Date(customer.firstOrderDate)) {
        customer.firstOrderDate = order.CreatedAt;
      }

      // Try to extract email from order or buyer data
      if (!customer.email && order.CustomerEmail) {
        customer.email = order.CustomerEmail;
      }
    });

    // Convert map to array and sort by total spent (highest first)
    sellerCustomers.customersList = Array.from(customerMap.values())
      .sort((a, b) => b.totalSpent - a.totalSpent);

    renderCustomers(sellerCustomers.customersList);

  } catch (error) {
    console.error('Error loading customers:', error);
    throw error;
  }
}

// =============================================
//  RENDER FUNCTIONS
// =============================================

/**
 * Render customers table
 */
function renderCustomers(customers) {
  const tbody = sellerCustomers.customersTableBody;
  const empty = sellerCustomers.emptyState;

  if (!tbody) return;

  if (customers.length === 0) {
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
  customers.forEach((customer, index) => {
    const initials = getInitials(customer.name);
    const avatarColor = getAvatarColor(index);

    html += `
      <tr data-customer-id="${customer.customerId}">
        <td>
          <div class="customer-cell">
            <div class="avatar" style="background: ${avatarColor};">
              ${initials}
            </div>
            <div>
              <strong>${customer.name}</strong>
            </div>
          </div>
        </td>
        <td>${customer.email || '—'}</td>
        <td>${customer.phone || '—'}</td>
        <td>${customer.totalOrders}</td>
        <td>${formatPrice(customer.totalSpent)} EGP</td>
        <td>${formatDate(customer.lastOrderDate)}</td>
        <td>
          <button class="action-btn view-customer-btn" data-customer-id="${customer.customerId}">
            <i class="fas fa-eye"></i>
          </button>
          <button class="action-btn email-customer-btn" data-customer-id="${customer.customerId}" data-email="${customer.email || ''}">
            <i class="fas fa-envelope"></i>
          </button>
        </td>
      </tr>
    `;
  });

  tbody.innerHTML = html;

  // Add event listeners
  tbody.querySelectorAll('.view-customer-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const customerId = this.dataset.customerId;
      showCustomerDetails(customerId);
    });
  });

  tbody.querySelectorAll('.email-customer-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const email = this.dataset.email;
      if (email && email !== '—') {
        window.location.href = `mailto:${email}`;
      } else {
        showError('لا يوجد بريد إلكتروني لهذا العميل.');
      }
    });
  });

  // Click on row to view customer details
  tbody.querySelectorAll('tr').forEach(row => {
    row.addEventListener('click', function() {
      const customerId = this.dataset.customerId;
      if (customerId) {
        showCustomerDetails(customerId);
      }
    });
  });
}

// =============================================
//  CUSTOMER DETAILS MODAL
// =============================================

/**
 * Show customer details modal
 */
function showCustomerDetails(customerId) {
  const customer = sellerCustomers.customersList.find(c => c.customerId === customerId);

  if (!customer) {
    showError('العميل غير موجود.');
    return;
  }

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

  // Get customer's orders
  const customerOrders = sellerCustomers.ordersList
    .filter(o => o.CustomerName === customer.name || o.CustomerPhone === customer.phone)
    .sort((a, b) => new Date(b.CreatedAt) - new Date(a.CreatedAt))
    .slice(0, 10);

  let ordersHtml = '';
  if (customerOrders.length === 0) {
    ordersHtml = `
      <tr>
        <td colspan="3" style="text-align: center; color: var(--text-secondary); padding: 12px;">
          لا توجد طلبات لهذا العميل.
        </td>
      </tr>
    `;
  } else {
    customerOrders.forEach(order => {
      const statusText = getStatusText(order.Status);
      const statusClass = getStatusClass(order.Status);
      ordersHtml += `
        <tr>
          <td><strong>#${order.OrderID}</strong></td>
          <td>${formatPrice(parseFloat(order.TotalAmount) || 0)} EGP</td>
          <td><span class="status-badge status-${statusClass}">${statusText}</span></td>
          <td>${formatDate(order.CreatedAt)}</td>
        </tr>
      `;
    });
  }

  modal.innerHTML = `
    <div style="
      background: var(--card-bg);
      border-radius: var(--radius);
      padding: 32px;
      max-width: 600px;
      width: 100%;
      box-shadow: var(--shadow-lg);
      max-height: 90vh;
      overflow-y: auto;
    ">
      <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 20px;">
        <h3 style="font-weight: 800; font-size: 1.2rem; display: flex; align-items: center; gap: 12px;">
          <span style="
            width: 40px;
            height: 40px;
            border-radius: 50%;
            background: ${getAvatarColor(0)};
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 700;
            font-size: 1rem;
          ">
            ${getInitials(customer.name)}
          </span>
          ${customer.name}
        </h3>
        <button id="closeModalBtn" style="
          background: none;
          border: none;
          font-size: 1.5rem;
          cursor: pointer;
          color: var(--text-secondary);
          padding: 4px 8px;
        ">
          <i class="fas fa-times"></i>
        </button>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px;">
        <div style="background: var(--bg); border-radius: var(--radius-sm); padding: 12px 16px;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">إجمالي الطلبات</div>
          <div style="font-weight: 800; font-size: 1.3rem;">${customer.totalOrders}</div>
        </div>
        <div style="background: var(--bg); border-radius: var(--radius-sm); padding: 12px 16px;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">إجمالي المشتريات</div>
          <div style="font-weight: 800; font-size: 1.3rem; color: var(--primary);">${formatPrice(customer.totalSpent)} EGP</div>
        </div>
        <div style="background: var(--bg); border-radius: var(--radius-sm); padding: 12px 16px;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">أول طلب</div>
          <div style="font-weight: 600; font-size: 0.95rem;">${formatDate(customer.firstOrderDate)}</div>
        </div>
        <div style="background: var(--bg); border-radius: var(--radius-sm); padding: 12px 16px;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">آخر طلب</div>
          <div style="font-weight: 600; font-size: 0.95rem;">${formatDate(customer.lastOrderDate)}</div>
        </div>
      </div>

      <div style="margin-bottom: 12px;">
        <div style="font-weight: 600; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 4px;">
          <i class="fas fa-phone" style="margin-left: 8px;"></i> رقم الهاتف
        </div>
        <div>${customer.phone || 'غير متوفر'}</div>
      </div>

      <div style="margin-bottom: 20px;">
        <div style="font-weight: 600; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 4px;">
          <i class="fas fa-envelope" style="margin-left: 8px;"></i> البريد الإلكتروني
        </div>
        <div>${customer.email || 'غير متوفر'}</div>
      </div>

      <div>
        <div style="font-weight: 700; margin-bottom: 8px;">
          <i class="fas fa-clock" style="color: var(--primary); margin-left: 8px;"></i>
          آخر الطلبات
        </div>
        <div style="overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; font-size: 0.9rem;">
            <thead>
              <tr>
                <th style="text-align: right; padding: 8px; color: var(--text-secondary); border-bottom: 1px solid rgba(0,0,0,0.04);">#الطلب</th>
                <th style="text-align: right; padding: 8px; color: var(--text-secondary); border-bottom: 1px solid rgba(0,0,0,0.04);">المبلغ</th>
                <th style="text-align: right; padding: 8px; color: var(--text-secondary); border-bottom: 1px solid rgba(0,0,0,0.04);">الحالة</th>
                <th style="text-align: right; padding: 8px; color: var(--text-secondary); border-bottom: 1px solid rgba(0,0,0,0.04);">التاريخ</th>
              </tr>
            </thead>
            <tbody>
              ${ordersHtml}
            </tbody>
          </table>
        </div>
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

  // Close button
  modal.querySelector('#closeModalBtn').addEventListener('click', function() {
    modal.remove();
  });
}

// =============================================
//  SEARCH AND FILTER
// =============================================

/**
 * Handle search
 */
function handleSearch() {
  const query = sellerCustomers.searchInput ? sellerCustomers.searchInput.value.trim().toLowerCase() : '';

  if (!query) {
    renderCustomers(sellerCustomers.customersList);
    return;
  }

  const filtered = sellerCustomers.customersList.filter(c =>
    (c.name && c.name.toLowerCase().includes(query)) ||
    (c.phone && c.phone.includes(query)) ||
    (c.email && c.email.toLowerCase().includes(query))
  );

  renderCustomers(filtered);
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show loading state
 */
function showLoading(isLoading) {
  const spinner = sellerCustomers.loadingSpinner;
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
 * Get initials from name
 */
function getInitials(name) {
  if (!name) return 'ع';
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return parts[0].charAt(0) + parts[1].charAt(0);
  }
  return name.charAt(0).toUpperCase();
}

/**
 * Get avatar color based on index
 */
function getAvatarColor(index) {
  const colors = [
    'var(--primary, #3730A3)',
    'var(--secondary, #7C3AED)',
    'var(--accent, #14B8A6)',
    'var(--warning, #F59E0B)',
    'var(--error, #EF4444)',
    '#10B981',
    '#8B5CF6',
    '#F472B6',
    '#60A5FA',
  ];
  return colors[index % colors.length];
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
 * Get seller store by user ID
 */
async function getSellerStoreByUser(userId) {
  try {
    const result = await getSellers();
    if (result.success && result.data) {
      const seller = result.data.find(s => s.UserID === userId);
      return { success: true, data: seller };
    }
    return { success: false, data: null };
  } catch (error) {
    console.warn('Error getting seller store:', error);
    return { success: false, data: null };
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
      } else if (text.includes('الطلبات')) {
        window.location.href = 'orders.html';
      } else if (text.includes('العملاء')) {
        // Already on customers page
      } else if (text.includes('إعدادات المتجر')) {
        window.location.href = 'store-settings.html';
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
  if (sellerCustomers.searchBtn) {
    sellerCustomers.searchBtn.addEventListener('click', handleSearch);
  }
  if (sellerCustomers.searchInput) {
    sellerCustomers.searchInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSearch();
      }
    });
  }

  // Sidebar navigation
  setupSidebarNavigation();
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize seller customers page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSellerCustomers);
} else {
  initSellerCustomers();
}

// Expose public functions
window.VexoraSellerCustomers = {
  initSellerCustomers,
  loadCustomers,
  renderCustomers,
  handleSearch,
  showCustomerDetails,
};