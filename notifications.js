/**
 * VEXORA — Notifications Page Logic
 * Handles loading notifications, marking as read, dismissing, and marking all as read.
 */

// =============================================
//  DOM References
// =============================================
const notifications = {
  // Notifications container
  notifList: document.getElementById('notifList'),
  loadingSpinner: document.getElementById('loadingSpinner'),
  emptyState: document.getElementById('emptyState'),

  // Buttons
  markAllReadBtn: document.getElementById('markAllReadBtn'),

  // Notification data
  notificationsList: [],
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize notifications page
 */
async function initNotifications() {
  try {
    // Check if user is authenticated
    const user = getCurrentUser();

    if (!user) {
      window.location.href = 'login.html';
      return;
    }

    // Show loading
    showLoading(true);

    // Load notifications
    await loadNotifications(user);

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing notifications:', error);
    showError('حدث خطأ في تحميل الإشعارات. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load notifications from API
 */
async function loadNotifications(user) {
  try {
    const result = await getNotifications(user.userId);

    if (result.success && result.data) {
      // Sort notifications by createdAt (newest first)
      notifications.notificationsList = result.data.sort((a, b) => {
        return new Date(b.CreatedAt) - new Date(a.CreatedAt);
      });

      renderNotifications(notifications.notificationsList);

    } else {
      notifications.notificationsList = [];
      renderNotifications([]);
      if (result.message) {
        showError(result.message);
      }
    }
  } catch (error) {
    console.error('Error loading notifications:', error);
    throw error;
  }
}

// =============================================
//  RENDER FUNCTIONS
// =============================================

/**
 * Render notifications
 */
function renderNotifications(items) {
  const container = notifications.notifList;
  const empty = notifications.emptyState;

  if (!container) return;

  if (items.length === 0) {
    if (empty) {
      empty.style.display = 'block';
    }
    container.style.display = 'none';
    return;
  }

  if (empty) {
    empty.style.display = 'none';
  }
  container.style.display = 'block';

  let html = '';
  items.forEach((item, index) => {
    const isRead = item.IsRead === 'TRUE' || item.IsRead === true;
    const icon = getNotificationIcon(item.Type);
    const iconColor = getNotificationColor(item.Type);
    const timeAgo = getTimeAgo(item.CreatedAt);

    html += `
      <div class="notif-item ${isRead ? '' : 'unread'}" data-notif-id="${item.NotificationID}" data-index="${index}">
        <div class="notif-icon" style="color: ${iconColor};">
          <i class="${icon}"></i>
        </div>
        <div class="notif-content">
          <div class="text">
            <strong>${item.Title || 'إشعار'}</strong>
            <span>${item.Message || ''}</span>
          </div>
          <div class="time">${timeAgo}</div>
        </div>
        <div class="notif-actions">
          ${!isRead ? `<button class="mark-read" data-index="${index}"><i class="fas fa-check"></i> قرأت</button>` : ''}
          <button class="dismiss" data-index="${index}"><i class="fas fa-times"></i></button>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;

  // Add event listeners
  container.querySelectorAll('.mark-read').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const index = parseInt(this.dataset.index);
      markAsRead(index);
    });
  });

  container.querySelectorAll('.dismiss').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const index = parseInt(this.dataset.index);
      dismissNotification(index);
    });
  });

  // Click on notification to view details (if applicable)
  container.querySelectorAll('.notif-item').forEach(item => {
    item.addEventListener('click', function() {
      const index = parseInt(this.dataset.index);
      handleNotificationClick(index);
    });
  });

  // Update mark all read button visibility
  const hasUnread = items.some(item => item.IsRead !== 'TRUE' && item.IsRead !== true);
  if (notifications.markAllReadBtn) {
    notifications.markAllReadBtn.style.display = hasUnread ? 'inline-block' : 'none';
  }
}

// =============================================
//  INTERACTION HANDLERS
// =============================================

/**
 * Mark a single notification as read
 */
async function markAsRead(index) {
  const item = notifications.notificationsList[index];
  if (!item) return;

  // If already read, skip
  if (item.IsRead === 'TRUE' || item.IsRead === true) {
    return;
  }

  try {
    const result = await markNotificationAsRead(item.NotificationID);

    if (result.success) {
      // Update local data
      item.IsRead = 'TRUE';
      notifications.notificationsList[index] = item;

      // Re-render
      renderNotifications(notifications.notificationsList);

      // Update badge count
      updateNotificationBadge();

    } else {
      showError(result.message || 'فشل تحديث الإشعار.');
    }
  } catch (error) {
    console.error('Error marking notification as read:', error);
    showError('حدث خطأ في تحديث الإشعار.');
  }
}

/**
 * Dismiss a notification
 */
async function dismissNotification(index) {
  const item = notifications.notificationsList[index];
  if (!item) return;

  try {
    // If notification is unread, mark as read first
    if (item.IsRead !== 'TRUE' && item.IsRead !== true) {
      await markNotificationAsRead(item.NotificationID);
    }

    // Remove from local data
    notifications.notificationsList.splice(index, 1);

    // Re-render
    renderNotifications(notifications.notificationsList);

    // Update badge count
    updateNotificationBadge();

    showSuccess('تم حذف الإشعار.');

  } catch (error) {
    console.error('Error dismissing notification:', error);
    showError('حدث خطأ في حذف الإشعار.');
  }
}

/**
 * Mark all notifications as read
 */
async function markAllAsRead() {
  const unreadItems = notifications.notificationsList.filter(
    item => item.IsRead !== 'TRUE' && item.IsRead !== true
  );

  if (unreadItems.length === 0) {
    showError('لا توجد إشعارات غير مقروءة.');
    return;
  }

  try {
    // Mark each unread notification as read
    let successCount = 0;
    for (const item of unreadItems) {
      const result = await markNotificationAsRead(item.NotificationID);
      if (result.success) {
        item.IsRead = 'TRUE';
        successCount++;
      }
    }

    if (successCount > 0) {
      // Re-render
      renderNotifications(notifications.notificationsList);

      // Update badge count
      updateNotificationBadge();

      showSuccess(`تم تعليم ${successCount} إشعار كمقروء.`);
    } else {
      showError('فشل تعليم الإشعارات كمقروءة.');
    }
  } catch (error) {
    console.error('Error marking all as read:', error);
    showError('حدث خطأ في تعليم الإشعارات كمقروءة.');
  }
}

/**
 * Handle notification click (expand details or navigate)
 */
function handleNotificationClick(index) {
  const item = notifications.notificationsList[index];
  if (!item) return;

  // If unread, mark as read
  if (item.IsRead !== 'TRUE' && item.IsRead !== true) {
    markAsRead(index);
  }

  // If notification has a link, navigate
  if (item.Link) {
    window.location.href = item.Link;
  } else {
    // Show detailed notification in a modal or expand
    showNotificationDetail(item);
  }
}

/**
 * Show notification detail (popup/expand)
 */
function showNotificationDetail(item) {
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
  `;

  modal.innerHTML = `
    <div style="
      background: var(--card-bg);
      border-radius: var(--radius);
      padding: 32px;
      max-width: 500px;
      width: 90%;
      box-shadow: var(--shadow-lg);
      max-height: 80vh;
      overflow-y: auto;
    ">
      <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 16px;">
        <h3 style="font-weight: 800; font-size: 1.2rem;">${item.Title || 'إشعار'}</h3>
        <button onclick="this.closest('div[style]').remove()" style="
          background: none;
          border: none;
          font-size: 1.5rem;
          cursor: pointer;
          color: var(--text-secondary);
          padding: 4px 8px;
        ">×</button>
      </div>
      <p style="color: var(--text-secondary); line-height: 1.8; margin-bottom: 12px;">${item.Message || ''}</p>
      <div style="color: var(--text-secondary); font-size: 0.85rem;">
        ${formatDate(item.CreatedAt)}
      </div>
      <button onclick="this.closest('div[style]').remove()" style="
        margin-top: 16px;
        background: var(--primary);
        color: white;
        border: none;
        padding: 10px 24px;
        border-radius: 60px;
        font-weight: 700;
        cursor: pointer;
        font-family: var(--font);
        width: 100%;
      ">إغلاق</button>
    </div>
  `;

  document.body.appendChild(modal);

  // Close on backdrop click
  modal.addEventListener('click', function(e) {
    if (e.target === this) {
      this.remove();
    }
  });
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show loading state
 */
function showLoading(isLoading) {
  const spinner = notifications.loadingSpinner;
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
 * Get notification icon based on type
 */
function getNotificationIcon(type) {
  const iconMap = {
    'ORDER': 'fas fa-shopping-bag',
    'ORDER_STATUS': 'fas fa-truck',
    'REVIEW': 'fas fa-star',
    'SELLER_APPROVAL': 'fas fa-store',
    'PROMOTION': 'fas fa-tag',
    'SYSTEM': 'fas fa-bell',
    'MESSAGE': 'fas fa-envelope',
    'PAYMENT': 'fas fa-credit-card',
    'SHIPPING': 'fas fa-shipping-fast',
    'DEFAULT': 'fas fa-bell',
  };
  return iconMap[type] || iconMap.DEFAULT;
}

/**
 * Get notification icon color based on type
 */
function getNotificationColor(type) {
  const colorMap = {
    'ORDER': 'var(--primary, #3730A3)',
    'ORDER_STATUS': 'var(--secondary, #7C3AED)',
    'REVIEW': 'var(--warning, #F59E0B)',
    'SELLER_APPROVAL': 'var(--success, #10B981)',
    'PROMOTION': 'var(--accent, #14B8A6)',
    'SYSTEM': 'var(--text-secondary, #64748B)',
    'MESSAGE': 'var(--primary, #3730A3)',
    'PAYMENT': 'var(--success, #10B981)',
    'SHIPPING': 'var(--secondary, #7C3AED)',
    'DEFAULT': 'var(--text-secondary, #64748B)',
  };
  return colorMap[type] || colorMap.DEFAULT;
}

/**
 * Get time ago string
 */
function getTimeAgo(dateString) {
  if (!dateString) return '';

  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHour = Math.floor(diffMs / 3600000);
    const diffDay = Math.floor(diffMs / 86400000);

    if (diffMin < 1) return 'الآن';
    if (diffMin < 60) return `منذ ${diffMin} دقيقة`;
    if (diffHour < 24) return `منذ ${diffHour} ساعة`;
    if (diffDay < 7) return `منذ ${diffDay} يوم`;
    return formatDate(dateString);
  } catch (e) {
    return dateString;
  }
}

/**
 * Format date
 */
function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Update notification badge count
 */
function updateNotificationBadge() {
  const unreadCount = notifications.notificationsList.filter(
    item => item.IsRead !== 'TRUE' && item.IsRead !== true
  ).length;

  const badges = document.querySelectorAll('.notif-badge, .badge-notif');
  badges.forEach(badge => {
    if (unreadCount > 0) {
      badge.textContent = unreadCount;
      badge.style.display = 'inline-block';
    } else {
      badge.style.display = 'none';
    }
  });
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
  // Mark all as read
  if (notifications.markAllReadBtn) {
    notifications.markAllReadBtn.addEventListener('click', markAllAsRead);
  }

  // Listen for notification updates from other tabs/windows
  window.addEventListener('storage', function(e) {
    if (e.key === 'vexora_session') {
      // Reload notifications if session changed
      const user = getCurrentUser();
      if (user) {
        loadNotifications(user);
      }
    }
  });
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize notifications page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initNotifications);
} else {
  initNotifications();
}

// Expose public functions
window.VexoraNotifications = {
  initNotifications,
  loadNotifications,
  renderNotifications,
  markAsRead,
  dismissNotification,
  markAllAsRead,
  updateNotificationBadge,
};