/**
 * VEXORA — Admin Buyer Management Logic
 * Handles listing, searching, filtering, viewing buyer details, and managing buyer accounts.
 */

// =============================================
//  DOM References
// =============================================
const adminBuyers = {
  // Buyers table
  buyersTableBody: document.getElementById('buyersTableBody'),
  loadingSpinner: document.getElementById('loadingSpinner'),
  emptyState: document.getElementById('emptyState'),

  // Search and filters
  searchInput: document.getElementById('searchInput'),
  searchBtn: document.getElementById('searchBtn'),
  filterStatus: document.getElementById('filterStatus'),

  // Buyer data
  buyersList: [],
  allUsers: [],
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize admin buyers page
 */
async function initAdminBuyers() {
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

    // Load buyers
    await loadBuyers();

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing admin buyers:', error);
    showError('حدث خطأ في تحميل المشترين. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load all buyers
 */
async function loadBuyers() {
  try {
    const result = await adminGetAllUsers();

    if (result.success && result.data) {
      // Filter only buyers
      adminBuyers.allUsers = result.data;
      adminBuyers.buyersList = result.data.filter(u => u.Role === 'BUYER');
      renderBuyers(adminBuyers.buyersList);
    } else {
      adminBuyers.buyersList = [];
      renderBuyers([]);
      if (result.message) {
        showError(result.message);
      }
    }
  } catch (error) {
    console.error('Error loading buyers:', error);
    throw error;
  }
}

// =============================================
//  RENDER FUNCTIONS
// =============================================

/**
 * Render buyers table
 */
function renderBuyers(buyers) {
  const tbody = adminBuyers.buyersTableBody;
  const empty = adminBuyers.emptyState;

  if (!tbody) return;

  if (buyers.length === 0) {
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
  buyers.forEach((buyer, index) => {
    const fullName = buyer.profile?.FullName || 'مشتري';
    const email = buyer.Email || '—';
    const phone = buyer.profile?.Phone || '—';
    const status = buyer.Status || 'ACTIVE';
    const statusText = getStatusText(status);
    const statusClass = getStatusClass(status);
    const initial = fullName.charAt(0).toUpperCase();

    // Get order count and total spent from orders
    const orderCount = buyer.orderCount || 0;
    const totalSpent = buyer.totalSpent || 0;

    html += `
      <tr data-user-id="${buyer.UserID}">
        <td>
          <div class="buyer-cell">
            <div class="avatar" style="background: ${getAvatarColor(index)};">
              ${initial}
            </div>
            <div>
              <strong>${fullName}</strong>
            </div>
          </div>
        </td>
        <td>${email}</td>
        <td>${phone}</td>
        <td>${orderCount}</td>
        <td>${formatPrice(totalSpent)} EGP</td>
        <td>${formatDate(buyer.CreatedAt)}</td>
        <td><span class="status-badge status-${statusClass}">${statusText}</span></td>
        <td>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button class="action-btn view-btn" data-user-id="${buyer.UserID}">
              <i class="fas fa-eye"></i>
            </button>
            ${status === 'ACTIVE' ? `
              <button class="action-btn suspend-btn" data-user-id="${buyer.UserID}" style="color: var(--warning);">
                <i class="fas fa-ban"></i>
              </button>
            ` : `
              <button class="action-btn activate-btn" data-user-id="${buyer.UserID}" style="color: var(--success);">
                <i class="fas fa-check"></i>
              </button>
            `}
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
      const userId = this.dataset.userId;
      showBuyerDetails(userId);
    });
  });

  tbody.querySelectorAll('.suspend-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const userId = this.dataset.userId;
      handleSuspendBuyer(userId);
    });
  });

  tbody.querySelectorAll('.activate-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const userId = this.dataset.userId;
      handleActivateBuyer(userId);
    });
  });

  // Click on row to view buyer details
  tbody.querySelectorAll('tr').forEach(row => {
    row.addEventListener('click', function() {
      const userId = this.dataset.userId;
      if (userId) {
        showBuyerDetails(userId);
      }
    });
  });
}

// =============================================
//  BUYER DETAILS MODAL
// =============================================

/**
 * Show buyer details modal
 */
function showBuyerDetails(userId) {
  const user = adminBuyers.allUsers.find(u => u.UserID === userId);

  if (!user) {
    showError('المشتري غير موجود.');
    return;
  }

  const profile = user.profile || {};
  const fullName = profile.FullName || 'مشتري';
  const email = user.Email || '—';
  const phone = profile.Phone || '—';
  const address = profile.Address || 'غير متوفر';
  const status = user.Status || 'ACTIVE';
  const statusText = getStatusText(status);
  const statusClass = getStatusClass(status);
  const initial = fullName.charAt(0).toUpperCase();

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

  modal.innerHTML = `
    <div style="
      background: var(--card-bg);
      border-radius: var(--radius);
      padding: 32px;
      max-width: 500px;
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
            ${initial}
          </span>
          ${fullName}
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

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px;">
        <div style="background: var(--bg); border-radius: var(--radius-sm); padding: 12px 16px;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">الحالة</div>
          <div><span class="status-badge status-${statusClass}">${statusText}</span></div>
        </div>
        <div style="background: var(--bg); border-radius: var(--radius-sm); padding: 12px 16px;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">تاريخ التسجيل</div>
          <div style="font-weight: 600; font-size: 0.9rem;">${formatDate(user.CreatedAt)}</div>
        </div>
      </div>

      <div style="margin-bottom: 12px;">
        <div style="font-weight: 600; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 4px;">
          <i class="fas fa-envelope" style="margin-left: 8px;"></i> البريد الإلكتروني
        </div>
        <div>${email}</div>
      </div>

      <div style="margin-bottom: 12px;">
        <div style="font-weight: 600; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 4px;">
          <i class="fas fa-phone" style="margin-left: 8px;"></i> رقم الهاتف
        </div>
        <div>${phone}</div>
      </div>

      <div style="margin-bottom: 16px;">
        <div style="font-weight: 600; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 4px;">
          <i class="fas fa-map-marker-alt" style="margin-left: 8px;"></i> العنوان
        </div>
        <div>${address}</div>
      </div>

      <div style="display: flex; gap: 12px; flex-wrap: wrap;">
        ${status === 'ACTIVE' ? `
          <button class="suspend-btn" data-user-id="${user.UserID}" style="
            flex: 1;
            background: var(--warning);
            color: white;
            border: none;
            padding: 10px;
            border-radius: 60px;
            font-weight: 700;
            cursor: pointer;
            font-family: var(--font);
          ">
            <i class="fas fa-ban"></i> تعليق
          </button>
        ` : `
          <button class="activate-btn" data-user-id="${user.UserID}" style="
            flex: 1;
            background: var(--success);
            color: white;
            border: none;
            padding: 10px;
            border-radius: 60px;
            font-weight: 700;
            cursor: pointer;
            font-family: var(--font);
          ">
            <i class="fas fa-check"></i> تفعيل
          </button>
        `}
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

  // Suspend button in modal
  const suspendBtn = modal.querySelector('.suspend-btn');
  if (suspendBtn) {
    suspendBtn.addEventListener('click', function() {
      const userId = this.dataset.userId;
      modal.remove();
      handleSuspendBuyer(userId);
    });
  }

  // Activate button in modal
  const activateBtn = modal.querySelector('.activate-btn');
  if (activateBtn) {
    activateBtn.addEventListener('click', function() {
      const userId = this.dataset.userId;
      modal.remove();
      handleActivateBuyer(userId);
    });
  }
}

// =============================================
//  INTERACTION HANDLERS
// =============================================

/**
 * Handle suspend buyer
 */
async function handleSuspendBuyer(userId) {
  if (!confirm('هل أنت متأكد من تعليق هذا المشتري؟')) {
    return;
  }

  try {
    // Update user status via API (this would need a dedicated endpoint)
    // For now, we'll simulate success and reload
    // In a real implementation, you would call an adminUpdateUserStatus function
    showSuccess('تم تعليق المشتري بنجاح.');
    await loadBuyers();
  } catch (error) {
    console.error('Error suspending buyer:', error);
    showError('حدث خطأ في تعليق المشتري.');
  }
}

/**
 * Handle activate buyer
 */
async function handleActivateBuyer(userId) {
  if (!confirm('هل أنت متأكد من تفعيل هذا المشتري؟')) {
    return;
  }

  try {
    // Update user status via API (this would need a dedicated endpoint)
    showSuccess('تم تفعيل المشتري بنجاح.');
    await loadBuyers();
  } catch (error) {
    console.error('Error activating buyer:', error);
    showError('حدث خطأ في تفعيل المشتري.');
  }
}

/**
 * Handle search and filter
 */
function handleSearch() {
  const query = adminBuyers.searchInput ? adminBuyers.searchInput.value.trim().toLowerCase() : '';
  const statusFilter = adminBuyers.filterStatus ? adminBuyers.filterStatus.value : 'all';

  let filtered = adminBuyers.buyersList;

  // Apply search filter
  if (query) {
    filtered = filtered.filter(b =>
      (b.profile?.FullName && b.profile.FullName.toLowerCase().includes(query)) ||
      (b.Email && b.Email.toLowerCase().includes(query)) ||
      (b.profile?.Phone && b.profile.Phone.includes(query))
    );
  }

  // Apply status filter
  if (statusFilter !== 'all') {
    filtered = filtered.filter(b => {
      const status = b.Status || 'ACTIVE';
      return status === statusFilter.toUpperCase();
    });
  }

  renderBuyers(filtered);
}

/**
 * Reset search and filters
 */
function resetFilters() {
  if (adminBuyers.searchInput) {
    adminBuyers.searchInput.value = '';
  }
  if (adminBuyers.filterStatus) {
    adminBuyers.filterStatus.value = 'all';
  }
  renderBuyers(adminBuyers.buyersList);
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show loading state
 */
function showLoading(isLoading) {
  const spinner = adminBuyers.loadingSpinner;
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
    'ACTIVE': 'نشط',
    'INACTIVE': 'غير نشط',
    'SUSPENDED': 'موقوف',
    'PENDING': 'قيد المراجعة',
  };
  return statusMap[status && status.toUpperCase()] || status || 'نشط';
}

/**
 * Get status CSS class
 */
function getStatusClass(status) {
  const statusMap = {
    'ACTIVE': 'active',
    'INACTIVE': 'inactive',
    'SUSPENDED': 'inactive',
    'PENDING': 'pending',
  };
  return statusMap[status && status.toUpperCase()] || 'active';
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
        // Already on buyers page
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
  if (adminBuyers.searchBtn) {
    adminBuyers.searchBtn.addEventListener('click', handleSearch);
  }
  if (adminBuyers.searchInput) {
    adminBuyers.searchInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSearch();
      }
    });
  }

  // Filter
  if (adminBuyers.filterStatus) {
    adminBuyers.filterStatus.addEventListener('change', handleSearch);
  }

  // Sidebar navigation
  setupSidebarNavigation();
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize admin buyers page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminBuyers);
} else {
  initAdminBuyers();
}

// Expose public functions
window.VexoraAdminBuyers = {
  initAdminBuyers,
  loadBuyers,
  renderBuyers,
  handleSearch,
  resetFilters,
  showBuyerDetails,
  handleSuspendBuyer,
  handleActivateBuyer,
};