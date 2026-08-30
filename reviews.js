/**
 * VEXORA — Admin Review Management Logic
 * Handles listing, filtering, approving, rejecting, hiding, and deleting reviews for admin.
 */

// =============================================
//  DOM References
// =============================================
const adminReviews = {
  // Reviews table
  reviewsTableBody: document.getElementById('reviewsTableBody'),
  loadingSpinner: document.getElementById('loadingSpinner'),
  emptyState: document.getElementById('emptyState'),

  // Search and filters
  searchInput: document.getElementById('searchInput'),
  searchBtn: document.getElementById('searchBtn'),
  filterStatus: document.getElementById('filterStatus'),
  filterRating: document.getElementById('filterRating'),

  // Review data
  reviewsList: [],
  productsList: [],
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize admin reviews page
 */
async function initAdminReviews() {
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

    // Load reviews
    await loadReviews();

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing admin reviews:', error);
    showError('حدث خطأ في تحميل المراجعات. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load all reviews
 */
async function loadReviews() {
  try {
    // First, load all products to get product names
    const productsResult = await getProducts('', 1, 1000);
    if (productsResult.success && productsResult.data) {
      adminReviews.productsList = productsResult.data;
    }

    // Get reviews from API - since there's no direct getAllReviews endpoint,
    // we'll get reviews from each product
    let allReviews = [];

    if (adminReviews.productsList.length > 0) {
      for (const product of adminReviews.productsList) {
        try {
          const reviewsResult = await getProductReviews(product.ProductID);
          if (reviewsResult.success && reviewsResult.data) {
            // Attach product info to each review
            const reviewsWithProduct = reviewsResult.data.map(review => ({
              ...review,
              productTitle: product.Title || 'منتج',
              productId: product.ProductID,
              productImage: product.primaryImage || '',
            }));
            allReviews = allReviews.concat(reviewsWithProduct);
          }
        } catch (e) {
          console.warn('Could not load reviews for product:', product.ProductID);
        }
      }
    }

    // Sort by createdAt (newest first)
    allReviews.sort((a, b) => {
      return new Date(b.CreatedAt) - new Date(a.CreatedAt);
    });

    adminReviews.reviewsList = allReviews;
    renderReviews(adminReviews.reviewsList);

  } catch (error) {
    console.error('Error loading reviews:', error);
    adminReviews.reviewsList = [];
    renderReviews([]);
    if (error.message) {
      showError(error.message);
    }
  }
}

// =============================================
//  RENDER FUNCTIONS
// =============================================

/**
 * Render reviews table
 */
function renderReviews(reviews) {
  const tbody = adminReviews.reviewsTableBody;
  const empty = adminReviews.emptyState;

  if (!tbody) return;

  if (reviews.length === 0) {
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
  reviews.forEach((review, index) => {
    const rating = parseFloat(review.Rating) || 0;
    const stars = getStarRating(rating);
    const comment = review.Comment || 'لا يوجد تعليق';
    const status = review.Status || 'PENDING';
    const statusText = getStatusText(status);
    const statusClass = getStatusClass(status);
    const productTitle = review.productTitle || 'منتج';
    const buyerName = review.BuyerName || review.BuyerID || 'مشتري';

    html += `
      <tr data-review-id="${review.ReviewID}" data-product-id="${review.productId}">
        <td>
          <div style="display: flex; align-items: center; gap: 12px;">
            <div style="width: 40px; height: 40px; background: #f1f5f9; border-radius: 8px; overflow: hidden; flex-shrink: 0;">
              <img src="${review.productImage || ''}" alt="${productTitle}" 
                   style="width: 100%; height: 100%; object-fit: cover;"
                   onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2280%22 height=%2280%22 viewBox=%220 0 80 80%22%3E%3Crect width=%2280%22 height=%2280%22 fill=%22%23f1f5f9%22/%3E%3Ctext x=%2240%22 y=%2245%22 text-anchor=%22middle%22 font-size=%2232%22 fill=%22%2394a3b8%22%3E📦%3C/text%3E%3C/svg%3E'">
            </div>
            <div>
              <strong>${productTitle}</strong>
            </div>
          </div>
        </td>
        <td>${buyerName}</td>
        <td style="color: var(--warning);">${stars}</td>
        <td>
          <div style="max-width: 180px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--text-secondary);">
            ${comment}
          </div>
        </td>
        <td>${formatDate(review.CreatedAt)}</td>
        <td><span class="status-badge status-${statusClass}">${statusText}</span></td>
        <td>
          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
            <button class="action-btn view-btn" data-review-id="${review.ReviewID}">
              <i class="fas fa-eye"></i>
            </button>
            ${status === 'PENDING' ? `
              <button class="action-btn approve-btn" data-review-id="${review.ReviewID}" style="color: var(--success);">
                <i class="fas fa-check"></i>
              </button>
              <button class="action-btn reject-btn" data-review-id="${review.ReviewID}" style="color: var(--error);">
                <i class="fas fa-times"></i>
              </button>
            ` : ''}
            ${status === 'ACTIVE' ? `
              <button class="action-btn hide-btn" data-review-id="${review.ReviewID}" style="color: var(--warning);">
                <i class="fas fa-eye-slash"></i>
              </button>
            ` : ''}
            ${status === 'HIDDEN' ? `
              <button class="action-btn unhide-btn" data-review-id="${review.ReviewID}" style="color: var(--success);">
                <i class="fas fa-eye"></i>
              </button>
            ` : ''}
            <button class="action-btn danger delete-btn" data-review-id="${review.ReviewID}">
              <i class="fas fa-trash-alt"></i>
            </button>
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
      const reviewId = this.dataset.reviewId;
      showReviewDetails(reviewId);
    });
  });

  tbody.querySelectorAll('.approve-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const reviewId = this.dataset.reviewId;
      handleApproveReview(reviewId);
    });
  });

  tbody.querySelectorAll('.reject-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const reviewId = this.dataset.reviewId;
      handleRejectReview(reviewId);
    });
  });

  tbody.querySelectorAll('.hide-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const reviewId = this.dataset.reviewId;
      handleHideReview(reviewId);
    });
  });

  tbody.querySelectorAll('.unhide-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const reviewId = this.dataset.reviewId;
      handleUnhideReview(reviewId);
    });
  });

  tbody.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const reviewId = this.dataset.reviewId;
      handleDeleteReview(reviewId);
    });
  });

  // Click on row to view review details
  tbody.querySelectorAll('tr').forEach(row => {
    row.addEventListener('click', function() {
      const reviewId = this.dataset.reviewId;
      if (reviewId) {
        showReviewDetails(reviewId);
      }
    });
  });
}

// =============================================
//  REVIEW DETAILS MODAL
// =============================================

/**
 * Show review details modal
 */
function showReviewDetails(reviewId) {
  const review = adminReviews.reviewsList.find(r => r.ReviewID === reviewId);

  if (!review) {
    showError('المراجعة غير موجودة.');
    return;
  }

  const rating = parseFloat(review.Rating) || 0;
  const stars = getStarRating(rating);
  const status = review.Status || 'PENDING';
  const statusText = getStatusText(status);
  const statusClass = getStatusClass(status);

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
      <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 16px;">
        <h3 style="font-weight: 800; font-size: 1.2rem;">
          <i class="fas fa-star" style="color: var(--warning);"></i>
          تفاصيل المراجعة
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

      <div style="margin-bottom: 16px;">
        <div style="font-weight: 600; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 4px;">
          المنتج
        </div>
        <div style="display: flex; align-items: center; gap: 12px;">
          <div style="width: 40px; height: 40px; background: #f1f5f9; border-radius: 8px; overflow: hidden; flex-shrink: 0;">
            <img src="${review.productImage || ''}" alt="${review.productTitle}" 
                 style="width: 100%; height: 100%; object-fit: cover;"
                 onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2280%22 height=%2280%22 viewBox=%220 0 80 80%22%3E%3Crect width=%2280%22 height=%2280%22 fill=%22%23f1f5f9%22/%3E%3Ctext x=%2240%22 y=%2245%22 text-anchor=%22middle%22 font-size=%2232%22 fill=%22%2394a3b8%22%3E📦%3C/text%3E%3C/svg%3E'">
          </div>
          <div><strong>${review.productTitle || 'منتج'}</strong></div>
        </div>
      </div>

      <div style="margin-bottom: 12px;">
        <div style="font-weight: 600; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 4px;">
          المشتري
        </div>
        <div>${review.BuyerName || review.BuyerID || 'مشتري'}</div>
      </div>

      <div style="margin-bottom: 12px;">
        <div style="font-weight: 600; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 4px;">
          التقييم
        </div>
        <div style="color: var(--warning); font-size: 1.2rem;">${stars}</div>
      </div>

      <div style="margin-bottom: 12px;">
        <div style="font-weight: 600; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 4px;">
          التعليق
        </div>
        <div style="color: var(--text-secondary); line-height: 1.8; background: var(--bg); padding: 12px 16px; border-radius: var(--radius-sm);">
          ${review.Comment || 'لا يوجد تعليق.'}
        </div>
      </div>

      <div style="margin-bottom: 16px;">
        <div style="font-weight: 600; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 4px;">
          التاريخ
        </div>
        <div>${formatDate(review.CreatedAt)}</div>
      </div>

      <div style="margin-bottom: 16px;">
        <div style="font-weight: 600; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 4px;">
          الحالة
        </div>
        <div><span class="status-badge status-${statusClass}">${statusText}</span></div>
      </div>

      <div style="display: flex; gap: 12px; flex-wrap: wrap;">
        ${status === 'PENDING' ? `
          <button class="approve-btn" data-review-id="${review.ReviewID}" style="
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
          <button class="reject-btn" data-review-id="${review.ReviewID}" style="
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
        ` : ''}
        ${status === 'ACTIVE' ? `
          <button class="hide-btn" data-review-id="${review.ReviewID}" style="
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
            <i class="fas fa-eye-slash"></i> إخفاء
          </button>
        ` : ''}
        ${status === 'HIDDEN' ? `
          <button class="unhide-btn" data-review-id="${review.ReviewID}" style="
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
            <i class="fas fa-eye"></i> إظهار
          </button>
        ` : ''}
        <button class="delete-btn" data-review-id="${review.ReviewID}" style="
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
          <i class="fas fa-trash-alt"></i> حذف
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

  // Close button
  modal.querySelector('#closeModalBtn').addEventListener('click', function() {
    modal.remove();
  });

  // Action buttons in modal
  modal.querySelectorAll('.approve-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const reviewId = this.dataset.reviewId;
      modal.remove();
      handleApproveReview(reviewId);
    });
  });

  modal.querySelectorAll('.reject-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const reviewId = this.dataset.reviewId;
      modal.remove();
      handleRejectReview(reviewId);
    });
  });

  modal.querySelectorAll('.hide-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const reviewId = this.dataset.reviewId;
      modal.remove();
      handleHideReview(reviewId);
    });
  });

  modal.querySelectorAll('.unhide-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const reviewId = this.dataset.reviewId;
      modal.remove();
      handleUnhideReview(reviewId);
    });
  });

  modal.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const reviewId = this.dataset.reviewId;
      modal.remove();
      handleDeleteReview(reviewId);
    });
  });
}

// =============================================
//  REVIEW ACTION HANDLERS
// =============================================

/**
 * Handle approve review
 */
async function handleApproveReview(reviewId) {
  if (!confirm('هل أنت متأكد من الموافقة على هذه المراجعة؟')) {
    return;
  }

  try {
    // In a real implementation, you would call an updateReviewStatus API endpoint
    // For now, we'll simulate success
    await new Promise(resolve => setTimeout(resolve, 500));

    // Update local data
    const review = adminReviews.reviewsList.find(r => r.ReviewID === reviewId);
    if (review) {
      review.Status = 'ACTIVE';
    }

    showSuccess('تمت الموافقة على المراجعة بنجاح.');
    renderReviews(adminReviews.reviewsList);

  } catch (error) {
    console.error('Error approving review:', error);
    showError('حدث خطأ في الموافقة على المراجعة.');
  }
}

/**
 * Handle reject review
 */
async function handleRejectReview(reviewId) {
  if (!confirm('هل أنت متأكد من رفض هذه المراجعة؟')) {
    return;
  }

  try {
    // In a real implementation, you would call an updateReviewStatus API endpoint
    await new Promise(resolve => setTimeout(resolve, 500));

    // Update local data
    const review = adminReviews.reviewsList.find(r => r.ReviewID === reviewId);
    if (review) {
      review.Status = 'REJECTED';
    }

    showSuccess('تم رفض المراجعة بنجاح.');
    renderReviews(adminReviews.reviewsList);

  } catch (error) {
    console.error('Error rejecting review:', error);
    showError('حدث خطأ في رفض المراجعة.');
  }
}

/**
 * Handle hide review
 */
async function handleHideReview(reviewId) {
  if (!confirm('هل أنت متأكد من إخفاء هذه المراجعة؟')) {
    return;
  }

  try {
    await new Promise(resolve => setTimeout(resolve, 500));

    const review = adminReviews.reviewsList.find(r => r.ReviewID === reviewId);
    if (review) {
      review.Status = 'HIDDEN';
    }

    showSuccess('تم إخفاء المراجعة بنجاح.');
    renderReviews(adminReviews.reviewsList);

  } catch (error) {
    console.error('Error hiding review:', error);
    showError('حدث خطأ في إخفاء المراجعة.');
  }
}

/**
 * Handle unhide review
 */
async function handleUnhideReview(reviewId) {
  if (!confirm('هل أنت متأكد من إظهار هذه المراجعة؟')) {
    return;
  }

  try {
    await new Promise(resolve => setTimeout(resolve, 500));

    const review = adminReviews.reviewsList.find(r => r.ReviewID === reviewId);
    if (review) {
      review.Status = 'ACTIVE';
    }

    showSuccess('تم إظهار المراجعة بنجاح.');
    renderReviews(adminReviews.reviewsList);

  } catch (error) {
    console.error('Error unhiding review:', error);
    showError('حدث خطأ في إظهار المراجعة.');
  }
}

/**
 * Handle delete review
 */
async function handleDeleteReview(reviewId) {
  if (!confirm('هل أنت متأكد من حذف هذه المراجعة؟ لا يمكن التراجع عن هذا الإجراء.')) {
    return;
  }

  try {
    // In a real implementation, you would call a deleteReview API endpoint
    await new Promise(resolve => setTimeout(resolve, 500));

    // Remove from local data
    adminReviews.reviewsList = adminReviews.reviewsList.filter(r => r.ReviewID !== reviewId);

    showSuccess('تم حذف المراجعة بنجاح.');
    renderReviews(adminReviews.reviewsList);

  } catch (error) {
    console.error('Error deleting review:', error);
    showError('حدث خطأ في حذف المراجعة.');
  }
}

// =============================================
//  SEARCH AND FILTER
// =============================================

/**
 * Handle search and filter
 */
function handleSearch() {
  const query = adminReviews.searchInput ? adminReviews.searchInput.value.trim().toLowerCase() : '';
  const statusFilter = adminReviews.filterStatus ? adminReviews.filterStatus.value : 'all';
  const ratingFilter = adminReviews.filterRating ? parseInt(adminReviews.filterRating.value) : 0;

  let filtered = adminReviews.reviewsList;

  // Apply search filter
  if (query) {
    filtered = filtered.filter(r =>
      (r.productTitle && r.productTitle.toLowerCase().includes(query)) ||
      (r.Comment && r.Comment.toLowerCase().includes(query)) ||
      (r.BuyerName && r.BuyerName.toLowerCase().includes(query)) ||
      (r.BuyerID && r.BuyerID.toLowerCase().includes(query))
    );
  }

  // Apply status filter
  if (statusFilter !== 'all') {
    filtered = filtered.filter(r => {
      const status = r.Status || 'PENDING';
      return status === statusFilter.toUpperCase();
    });
  }

  // Apply rating filter
  if (ratingFilter > 0) {
    filtered = filtered.filter(r => {
      const rating = parseInt(r.Rating) || 0;
      return rating >= ratingFilter;
    });
  }

  renderReviews(filtered);
}

/**
 * Reset search and filters
 */
function resetFilters() {
  if (adminReviews.searchInput) {
    adminReviews.searchInput.value = '';
  }
  if (adminReviews.filterStatus) {
    adminReviews.filterStatus.value = 'all';
  }
  if (adminReviews.filterRating) {
    adminReviews.filterRating.value = '0';
  }
  renderReviews(adminReviews.reviewsList);
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show loading state
 */
function showLoading(isLoading) {
  const spinner = adminReviews.loadingSpinner;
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
 * Get star rating HTML
 */
function getStarRating(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;

  let stars = '';
  for (let i = 0; i < full; i++) stars += '★';
  if (half) stars += '½';
  for (let i = 0; i < empty; i++) stars += '☆';
  return stars;
}

/**
 * Get status display text
 */
function getStatusText(status) {
  const statusMap = {
    'PENDING': 'قيد المراجعة',
    'ACTIVE': 'منشورة',
    'REJECTED': 'مرفوضة',
    'HIDDEN': 'مخفية',
  };
  return statusMap[status && status.toUpperCase()] || status || 'قيد المراجعة';
}

/**
 * Get status CSS class
 */
function getStatusClass(status) {
  const statusMap = {
    'PENDING': 'pending',
    'ACTIVE': 'active',
    'REJECTED': 'inactive',
    'HIDDEN': 'hidden',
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
        window.location.href = 'orders.html';
      } else if (text.includes('التصنيفات')) {
        window.location.href = 'categories.html';
      } else if (text.includes('المراجعات')) {
        // Already on reviews page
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
  if (adminReviews.searchBtn) {
    adminReviews.searchBtn.addEventListener('click', handleSearch);
  }
  if (adminReviews.searchInput) {
    adminReviews.searchInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSearch();
      }
    });
  }

  // Filters
  if (adminReviews.filterStatus) {
    adminReviews.filterStatus.addEventListener('change', handleSearch);
  }
  if (adminReviews.filterRating) {
    adminReviews.filterRating.addEventListener('change', handleSearch);
  }

  // Sidebar navigation
  setupSidebarNavigation();
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize admin reviews page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminReviews);
} else {
  initAdminReviews();
}

// Expose public functions
window.VexoraAdminReviews = {
  initAdminReviews,
  loadReviews,
  renderReviews,
  handleSearch,
  resetFilters,
  showReviewDetails,
  handleApproveReview,
  handleRejectReview,
  handleHideReview,
  handleUnhideReview,
  handleDeleteReview,
};