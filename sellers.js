/**
 * VEXORA — Admin Seller Management Logic
 * Handles listing, searching, filtering, approving/rejecting sellers, and viewing seller details.
 */

// =============================================
//  DOM References
// =============================================
const adminSellers = {
  // Sellers table
  sellersTableBody: document.getElementById('sellersTableBody'),
  loadingSpinner: document.getElementById('loadingSpinner'),
  emptyState: document.getElementById('emptyState'),

  // Search and filters
  searchInput: document.getElementById('searchInput'),
  searchBtn: document.getElementById('searchBtn'),
  filterStatus: document.getElementById('filterStatus'),

  // Seller data
  sellersList: [],
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize admin sellers page
 */
async function initAdminSellers() {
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

    // Load sellers
    await loadSellers();

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing admin sellers:', error);
    showError('حدث خطأ في تحميل البائعين. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load all sellers
 */
async function loadSellers() {
  try {
    const result = await getSellers();

    if (result.success && result.data) {
      adminSellers.sellersList = result.data;
      renderSellers(adminSellers.sellersList);
    } else {
      adminSellers.sellersList = [];
      renderSellers([]);
      if (result.message) {
        showError(result.message);
      }
    }
  } catch (error) {
    console.error('Error loading sellers:', error);
    throw error;
  }
}

// =============================================
//  RENDER FUNCTIONS
// =============================================

/**
 * Render sellers table
 */
function renderSellers(sellers) {
  const tbody = adminSellers.sellersTableBody;
  const empty = adminSellers.emptyState;

  if (!tbody) return;

  if (sellers.length === 0) {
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
  sellers.forEach((seller, index) => {
    const statusText = getStatusText(seller.Status);
    const statusClass = getStatusClass(seller.Status);
    const storeName = seller.StoreName || 'متجر بدون اسم';
    const productsCount = seller.ProductsCount || 0;
    const rating = parseFloat(seller.Rating) || 0;
    const initial = storeName.charAt(0).toUpperCase();

    html += `
      <tr data-seller-id="${seller.SellerID}">
        <td>
          <div class="seller-cell">
            <div class="avatar" style="background: ${getAvatarColor(index)};">
              ${initial}
            </div>
            <div>
              <strong>${storeName}</strong>
            </div>
          </div>
        </td>
        <td>${seller.UserID || '—'}</td>
        <td>${productsCount}</td>
        <td>⭐ ${rating.toFixed(1)}</td>
        <td><span class="status-badge status-${statusClass}">${statusText}</span></td>
        <td>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button class="action-btn view-btn" data-seller-id="${seller.SellerID}">
              <i class="fas fa-eye"></i>
            </button>
            ${seller.Status !== 'APPROVED' && seller.Status !== 'ACTIVE' ? `
              <button class="action-btn approve-btn" data-seller-id="${seller.SellerID}" style="color: var(--success);">
                <i class="fas fa-check"></i>
              </button>
              <button class="action-btn reject-btn" data-seller-id="${seller.SellerID}" style="color: var(--error);">
                <i class="fas fa-times"></i>
              </button>
            ` : `
              <button class="action-btn suspend-btn" data-seller-id="${seller.SellerID}" style="color: var(--warning);">
                <i class="fas fa-ban"></i>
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
      const sellerId = this.dataset.sellerId;
      showSellerDetails(sellerId);
    });
  });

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

  tbody.querySelectorAll('.suspend-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const sellerId = this.dataset.sellerId;
      handleSuspendSeller(sellerId);
    });
  });

  // Click on row to view seller details
  tbody.querySelectorAll('tr').forEach(row => {
    row.addEventListener('click', function() {
      const sellerId = this.dataset.sellerId;
      if (sellerId) {
        showSellerDetails(sellerId);
      }
    });
  });
}

// =============================================
//  SELLER DETAILS MODAL
// =============================================

/**
 * Show seller details modal
 */
function showSellerDetails(sellerId) {
  const seller = adminSellers.sellersList.find(s => s.SellerID === sellerId);

  if (!seller) {
    showError('البائع غير موجود.');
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

  const storeName = seller.StoreName || 'متجر بدون اسم';
  const statusText = getStatusText(seller.Status);
  const statusClass = getStatusClass(seller.Status);
  const rating = parseFloat(seller.Rating) || 0;
  const productsCount = seller.ProductsCount || 0;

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
            ${storeName.charAt(0).toUpperCase()}
          </span>
          ${storeName}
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
          <div style="font-size: 0.8rem; color: var(--text-secondary);">التقييم</div>
          <div style="font-weight: 700;">⭐ ${rating.toFixed(1)}</div>
        </div>
        <div style="background: var(--bg); border-radius: var(--radius-sm); padding: 12px 16px;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">المنتجات</div>
          <div style="font-weight: 700;">${productsCount}</div>
        </div>
        <div style="background: var(--bg); border-radius: var(--radius-sm); padding: 12px 16px;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">تاريخ التسجيل</div>
          <div style="font-weight: 600; font-size: 0.9rem;">${formatDate(seller.CreatedAt)}</div>
        </div>
      </div>

      <div style="margin-bottom: 12px;">
        <div style="font-weight: 600; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 4px;">
          <i class="fas fa-user" style="margin-left: 8px;"></i> معرف البائع
        </div>
        <div>${seller.UserID || 'غير متوفر'}</div>
      </div>

      <div style="margin-bottom: 16px;">
        <div style="font-weight: 600; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 4px;">
          <i class="fas fa-info-circle" style="margin-left: 8px;"></i> الوصف
        </div>
        <div style="color: var(--text-secondary);">${seller.Description || 'لا يوجد وصف.'}</div>
      </div>

      <div style="display: flex; gap: 12px; flex-wrap: wrap;">
        ${seller.Status !== 'APPROVED' && seller.Status !== 'ACTIVE' ? `
          <button class="approve-btn" data-seller-id="${seller.SellerID}" style="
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
            <i class="fas fa-check"></i> موافقة
          </button>
          <button class="reject-btn" data-seller-id="${seller.SellerID}" style="
            flex: 1;
            background: var(--error);
            color: white;
            border: none;
            padding: 10px;
            border-radius: 60px;
            font-weight: 700;
            cursor: pointer;
            font-family: var(--font);
          ">
            <i class="fas fa-times"></i> رفض
          </button>
        ` : `
          <button class="suspend-btn" data-seller-id="${seller.SellerID}" style="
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

  // Approve button in modal
  const approveBtn = modal.querySelector('.approve-btn');
  if (approveBtn) {
    approveBtn.addEventListener('click', function() {
      const sellerId = this.dataset.sellerId;
      modal.remove();
      handleApproveSeller(sellerId);
    });
  }

  // Reject button in modal
  const rejectBtn = modal.querySelector('.reject-btn');
  if (rejectBtn) {
    rejectBtn.addEventListener('click', function() {
      const sellerId = this.dataset.sellerId;
      modal.remove();
      handleRejectSeller(sellerId);
    });
  }

  // Suspend button in modal
  const suspendBtn = modal.querySelector('.suspend-btn');
  if (suspendBtn) {
    suspendBtn.addEventListener('click', function() {
      const sellerId = this.dataset.sellerId;
      modal.remove();
      handleSuspendSeller(sellerId);
    });
  }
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
      await loadSellers();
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
      await loadSellers();
    } else {
      showError(result.message || 'فشل رفض البائع.');
    }
  } catch (error) {
    console.error('Error rejecting seller:', error);
    showError('حدث خطأ في رفض البائع.');
  }
}

/**
 * Handle suspend seller
 */
async function handleSuspendSeller(sellerId) {
  if (!confirm('هل أنت متأكد من تعليق هذا البائع؟')) {
    return;
  }

  try {
    const result = await adminApproveSeller(sellerId, 'SUSPENDED');

    if (result.success) {
      showSuccess('تم تعليق البائع بنجاح.');
      await loadSellers();
    } else {
      showError(result.message || 'فشل تعليق البائع.');
    }
  } catch (error) {
    console.error('Error suspending seller:', error);
    showError('حدث خطأ في تعليق البائع.');
  }
}

/**
 * Handle search and filter
 */
function handleSearch() {
  const query = adminSellers.searchInput ? adminSellers.searchInput.value.trim().toLowerCase() : '';
  const statusFilter = adminSellers.filterStatus ? adminSellers.filterStatus.value : 'all';

  let filtered = adminSellers.sellersList;

  // Apply search filter
  if (query) {
    filtered = filtered.filter(s =>
      (s.StoreName && s.StoreName.toLowerCase().includes(query)) ||
      (s.UserID && s.UserID.toLowerCase().includes(query)) ||
      (s.Description && s.Description.toLowerCase().includes(query))
    );
  }

  // Apply status filter
  if (statusFilter !== 'all') {
    filtered = filtered.filter(s => {
      const status = s.Status ? s.Status.toUpperCase() : 'PENDING';
      return status === statusFilter.toUpperCase();
    });
  }

  renderSellers(filtered);
}

/**
 * Reset search and filters
 */
function resetFilters() {
  if (adminSellers.searchInput) {
    adminSellers.searchInput.value = '';
  }
  if (adminSellers.filterStatus) {
    adminSellers.filterStatus.value = 'all';
  }
  renderSellers(adminSellers.sellersList);
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show loading state
 */
function showLoading(isLoading) {
  const spinner = adminSellers.loadingSpinner;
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
    'APPROVED': 'نشط',
    'ACTIVE': 'نشط',
    'PENDING': 'قيد المراجعة',
    'REJECTED': 'مرفوض',
    'SUSPENDED': 'موقوف',
    'INACTIVE': 'غير نشط',
  };
  return statusMap[status && status.toUpperCase()] || status || 'قيد المراجعة';
}

/**
 * Get status CSS class
 */
function getStatusClass(status) {
  const statusMap = {
    'APPROVED': 'active',
    'ACTIVE': 'active',
    'PENDING': 'pending',
    'REJECTED': 'inactive',
    'SUSPENDED': 'inactive',
    'INACTIVE': 'inactive',
  };
  return statusMap[status && status.toUpperCase()] || 'pending';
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
        // Already on sellers page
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
  if (adminSellers.searchBtn) {
    adminSellers.searchBtn.addEventListener('click', handleSearch);
  }
  if (adminSellers.searchInput) {
    adminSellers.searchInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSearch();
      }
    });
  }

  // Filter
  if (adminSellers.filterStatus) {
    adminSellers.filterStatus.addEventListener('change', handleSearch);
  }

  // Sidebar navigation
  setupSidebarNavigation();
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize admin sellers page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminSellers);
} else {
  initAdminSellers();
}

// Expose public functions
window.VexoraAdminSellers = {
  initAdminSellers,
  loadSellers,
  renderSellers,
  handleApproveSeller,
  handleRejectSeller,
  handleSuspendSeller,
  handleSearch,
  resetFilters,
  showSellerDetails,
};