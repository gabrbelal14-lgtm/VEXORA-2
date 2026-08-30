/**
 * VEXORA — Admin System Settings Logic
 * Handles general settings, commission fees, platform preferences, and system maintenance.
 */

// =============================================
//  DOM References
// =============================================
const adminSettings = {
  // General settings form
  generalForm: document.getElementById('generalForm'),
  platformName: document.getElementById('platformName'),
  defaultCurrency: document.getElementById('defaultCurrency'),
  defaultLocale: document.getElementById('defaultLocale'),
  platformLogo: document.getElementById('platformLogo'),
  logoPreview: document.getElementById('logoPreview'),
  logoUploadArea: document.getElementById('logoUploadArea'),
  removeLogoBtn: document.getElementById('removeLogoBtn'),

  // Commission & fees form
  commissionForm: document.getElementById('commissionForm'),
  sellerCommission: document.getElementById('sellerCommission'),
  minWithdrawal: document.getElementById('minWithdrawal'),
  maxWithdrawal: document.getElementById('maxWithdrawal'),
  withdrawalFee: document.getElementById('withdrawalFee'),

  // Preferences form
  preferencesForm: document.getElementById('preferencesForm'),
  autoApproveSellers: document.getElementById('autoApproveSellers'),
  enableEmailNotifications: document.getElementById('enableEmailNotifications'),
  enableSmsNotifications: document.getElementById('enableSmsNotifications'),
  maintenanceMode: document.getElementById('maintenanceMode'),
  allowGuestCheckout: document.getElementById('allowGuestCheckout'),

  // Danger zone
  clearDataBtn: document.getElementById('clearDataBtn'),
  disablePlatformBtn: document.getElementById('disablePlatformBtn'),

  // Loading states
  loadingSpinner: document.getElementById('loadingSpinner'),

  // Data
  settingsData: {},
  logoFile: null,
  logoBase64: null,
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize admin settings page
 */
async function initAdminSettings() {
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

    // Load settings
    await loadSettings();

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing admin settings:', error);
    showError('حدث خطأ في تحميل الإعدادات. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load system settings
 */
async function loadSettings() {
  try {
    // In a real implementation, you would call a getSettings API endpoint
    // For now, we'll use default settings or load from localStorage
    const savedSettings = localStorage.getItem('vexora_admin_settings');

    if (savedSettings) {
      try {
        adminSettings.settingsData = JSON.parse(savedSettings);
      } catch (e) {
        adminSettings.settingsData = getDefaultSettings();
      }
    } else {
      adminSettings.settingsData = getDefaultSettings();
    }

    // Fill form with settings data
    fillSettingsForm(adminSettings.settingsData);

  } catch (error) {
    console.error('Error loading settings:', error);
    adminSettings.settingsData = getDefaultSettings();
    fillSettingsForm(adminSettings.settingsData);
  }
}

/**
 * Get default settings
 */
function getDefaultSettings() {
  return {
    // General
    platformName: 'VEXORA',
    defaultCurrency: 'EGP',
    defaultLocale: 'ar-EG',
    platformLogo: '',

    // Commission & fees
    sellerCommission: 10,
    minWithdrawal: 500,
    maxWithdrawal: 100000,
    withdrawalFee: 0,

    // Preferences
    autoApproveSellers: false,
    enableEmailNotifications: true,
    enableSmsNotifications: false,
    maintenanceMode: false,
    allowGuestCheckout: false,
  };
}

/**
 * Fill settings form with data
 */
function fillSettingsForm(data) {
  // General settings
  if (adminSettings.platformName) {
    adminSettings.platformName.value = data.platformName || 'VEXORA';
  }
  if (adminSettings.defaultCurrency) {
    adminSettings.defaultCurrency.value = data.defaultCurrency || 'EGP';
  }
  if (adminSettings.defaultLocale) {
    adminSettings.defaultLocale.value = data.defaultLocale || 'ar-EG';
  }

  // Commission & fees
  if (adminSettings.sellerCommission) {
    adminSettings.sellerCommission.value = data.sellerCommission || 10;
  }
  if (adminSettings.minWithdrawal) {
    adminSettings.minWithdrawal.value = data.minWithdrawal || 500;
  }
  if (adminSettings.maxWithdrawal) {
    adminSettings.maxWithdrawal.value = data.maxWithdrawal || 100000;
  }
  if (adminSettings.withdrawalFee) {
    adminSettings.withdrawalFee.value = data.withdrawalFee || 0;
  }

  // Preferences
  if (adminSettings.autoApproveSellers) {
    adminSettings.autoApproveSellers.checked = data.autoApproveSellers || false;
  }
  if (adminSettings.enableEmailNotifications) {
    adminSettings.enableEmailNotifications.checked = data.enableEmailNotifications !== false;
  }
  if (adminSettings.enableSmsNotifications) {
    adminSettings.enableSmsNotifications.checked = data.enableSmsNotifications || false;
  }
  if (adminSettings.maintenanceMode) {
    adminSettings.maintenanceMode.checked = data.maintenanceMode || false;
  }
  if (adminSettings.allowGuestCheckout) {
    adminSettings.allowGuestCheckout.checked = data.allowGuestCheckout || false;
  }

  // Logo
  if (data.platformLogo && adminSettings.logoPreview) {
    adminSettings.logoPreview.innerHTML = `
      <img src="${data.platformLogo}" alt="شعار المنصة" style="max-width: 100%; max-height: 100%; object-fit: contain;">
    `;
    adminSettings.logoPreview.style.display = 'block';
    if (adminSettings.removeLogoBtn) {
      adminSettings.removeLogoBtn.style.display = 'inline-block';
    }
  }
}

// =============================================
//  LOGO HANDLING
// =============================================

/**
 * Handle logo upload
 */
function handleLogoUpload(e) {
  const files = e.target.files;
  if (!files || files.length === 0) return;

  const file = files[0];
  if (!file.type.startsWith('image/')) {
    showError('يرجى اختيار ملف صورة صالح.');
    return;
  }

  adminSettings.logoFile = file;

  const reader = new FileReader();
  reader.onload = function(event) {
    const imgData = event.target.result;
    adminSettings.logoBase64 = imgData;

    if (adminSettings.logoPreview) {
      adminSettings.logoPreview.innerHTML = `
        <img src="${imgData}" alt="شعار المنصة" style="max-width: 100%; max-height: 100%; object-fit: contain;">
      `;
      adminSettings.logoPreview.style.display = 'block';
    }

    if (adminSettings.removeLogoBtn) {
      adminSettings.removeLogoBtn.style.display = 'inline-block';
    }

    showSuccess('تم تحميل الشعار بنجاح.');
  };

  reader.readAsDataURL(file);

  // Reset file input
  e.target.value = '';
}

/**
 * Remove logo
 */
function removeLogo() {
  if (!confirm('هل أنت متأكد من إزالة الشعار؟')) {
    return;
  }

  adminSettings.logoFile = null;
  adminSettings.logoBase64 = null;

  if (adminSettings.logoPreview) {
    adminSettings.logoPreview.innerHTML = '';
    adminSettings.logoPreview.style.display = 'none';
  }

  if (adminSettings.removeLogoBtn) {
    adminSettings.removeLogoBtn.style.display = 'none';
  }

  adminSettings.settingsData.platformLogo = '';
  saveSettings();

  showSuccess('تم إزالة الشعار.');
}

/**
 * Setup drag and drop for logo
 */
function setupLogoDragAndDrop() {
  const area = adminSettings.logoUploadArea;
  if (!area) return;

  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    area.addEventListener(eventName, function(e) {
      e.preventDefault();
      e.stopPropagation();
    });
  });

  ['dragenter', 'dragover'].forEach(eventName => {
    area.addEventListener(eventName, function() {
      this.style.borderColor = 'var(--primary)';
      this.style.background = 'rgba(55, 48, 163, 0.04)';
    });
  });

  ['dragleave', 'drop'].forEach(eventName => {
    area.addEventListener(eventName, function() {
      this.style.borderColor = 'var(--text-secondary)';
      this.style.background = 'transparent';
    });
  });

  area.addEventListener('drop', function(e) {
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      if (adminSettings.platformLogo) {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(files[0]);
        adminSettings.platformLogo.files = dataTransfer.files;
        handleLogoUpload({ target: adminSettings.platformLogo });
      }
    }
  });

  area.addEventListener('click', function() {
    if (adminSettings.platformLogo) {
      adminSettings.platformLogo.click();
    }
  });
}

// =============================================
//  SETTINGS SAVE FUNCTIONS
// =============================================

/**
 * Save general settings
 */
async function handleSaveGeneral(e) {
  if (e) e.preventDefault();

  const platformName = adminSettings.platformName ? adminSettings.platformName.value.trim() : 'VEXORA';
  const defaultCurrency = adminSettings.defaultCurrency ? adminSettings.defaultCurrency.value : 'EGP';
  const defaultLocale = adminSettings.defaultLocale ? adminSettings.defaultLocale.value : 'ar-EG';

  if (!platformName) {
    showError('يرجى إدخال اسم المنصة.');
    return;
  }

  const btn = adminSettings.generalForm ? adminSettings.generalForm.querySelector('.btn-primary') : null;
  const originalText = btn ? btn.innerHTML : '';

  try {
    if (btn) {
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...';
      btn.disabled = true;
    }

    // Update settings data
    adminSettings.settingsData.platformName = platformName;
    adminSettings.settingsData.defaultCurrency = defaultCurrency;
    adminSettings.settingsData.defaultLocale = defaultLocale;

    // If logo was uploaded
    if (adminSettings.logoBase64) {
      // In a real implementation, you would upload the logo to the server
      // and get back a URL
      adminSettings.settingsData.platformLogo = adminSettings.logoBase64;
    }

    saveSettings();

    showSuccess('تم حفظ الإعدادات العامة بنجاح!');

  } catch (error) {
    console.error('Error saving general settings:', error);
    showError('حدث خطأ في حفظ الإعدادات العامة.');
  } finally {
    if (btn) {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  }
}

/**
 * Save commission settings
 */
async function handleSaveCommission(e) {
  if (e) e.preventDefault();

  const sellerCommission = parseFloat(adminSettings.sellerCommission ? adminSettings.sellerCommission.value : 10);
  const minWithdrawal = parseFloat(adminSettings.minWithdrawal ? adminSettings.minWithdrawal.value : 500);
  const maxWithdrawal = parseFloat(adminSettings.maxWithdrawal ? adminSettings.maxWithdrawal.value : 100000);
  const withdrawalFee = parseFloat(adminSettings.withdrawalFee ? adminSettings.withdrawalFee.value : 0);

  if (sellerCommission < 0 || sellerCommission > 100) {
    showError('نسبة العمولة يجب أن تكون بين 0 و 100.');
    return;
  }

  if (minWithdrawal < 0) {
    showError('الحد الأدنى للسحب يجب أن يكون أكبر من 0.');
    return;
  }

  if (maxWithdrawal < minWithdrawal) {
    showError('الحد الأقصى للسحب يجب أن يكون أكبر من الحد الأدنى.');
    return;
  }

  const btn = adminSettings.commissionForm ? adminSettings.commissionForm.querySelector('.btn-primary') : null;
  const originalText = btn ? btn.innerHTML : '';

  try {
    if (btn) {
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...';
      btn.disabled = true;
    }

    adminSettings.settingsData.sellerCommission = sellerCommission;
    adminSettings.settingsData.minWithdrawal = minWithdrawal;
    adminSettings.settingsData.maxWithdrawal = maxWithdrawal;
    adminSettings.settingsData.withdrawalFee = withdrawalFee;

    saveSettings();

    showSuccess('تم حفظ إعدادات العمولة والرسوم بنجاح!');

  } catch (error) {
    console.error('Error saving commission settings:', error);
    showError('حدث خطأ في حفظ إعدادات العمولة.');
  } finally {
    if (btn) {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  }
}

/**
 * Save preferences
 */
async function handleSavePreferences(e) {
  if (e) e.preventDefault();

  const autoApproveSellers = adminSettings.autoApproveSellers ? adminSettings.autoApproveSellers.checked : false;
  const enableEmailNotifications = adminSettings.enableEmailNotifications ? adminSettings.enableEmailNotifications.checked : true;
  const enableSmsNotifications = adminSettings.enableSmsNotifications ? adminSettings.enableSmsNotifications.checked : false;
  const maintenanceMode = adminSettings.maintenanceMode ? adminSettings.maintenanceMode.checked : false;
  const allowGuestCheckout = adminSettings.allowGuestCheckout ? adminSettings.allowGuestCheckout.checked : false;

  const btn = adminSettings.preferencesForm ? adminSettings.preferencesForm.querySelector('.btn-primary') : null;
  const originalText = btn ? btn.innerHTML : '';

  try {
    if (btn) {
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...';
      btn.disabled = true;
    }

    adminSettings.settingsData.autoApproveSellers = autoApproveSellers;
    adminSettings.settingsData.enableEmailNotifications = enableEmailNotifications;
    adminSettings.settingsData.enableSmsNotifications = enableSmsNotifications;
    adminSettings.settingsData.maintenanceMode = maintenanceMode;
    adminSettings.settingsData.allowGuestCheckout = allowGuestCheckout;

    saveSettings();

    showSuccess('تم حفظ التفضيلات بنجاح!');

  } catch (error) {
    console.error('Error saving preferences:', error);
    showError('حدث خطأ في حفظ التفضيلات.');
  } finally {
    if (btn) {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  }
}

/**
 * Save settings to localStorage
 */
function saveSettings() {
  try {
    localStorage.setItem('vexora_admin_settings', JSON.stringify(adminSettings.settingsData));
  } catch (e) {
    console.warn('Could not save settings:', e);
  }
}

// =============================================
//  DANGER ZONE FUNCTIONS
// =============================================

/**
 * Clear demo data
 */
function handleClearData() {
  if (!confirm('⚠️ تحذير: هذا الإجراء سيمسح جميع البيانات التجريبية. هل أنت متأكد؟')) {
    return;
  }

  if (!confirm('تأكيد نهائي: هل أنت متأكد من مسح جميع البيانات؟ لا يمكن التراجع عن هذا الإجراء.')) {
    return;
  }

  try {
    // In a real implementation, you would call a clearData API endpoint
    // For now, we'll simulate success
    showSuccess('تم مسح البيانات التجريبية بنجاح.');
  } catch (error) {
    console.error('Error clearing data:', error);
    showError('حدث خطأ في مسح البيانات.');
  }
}

/**
 * Disable platform
 */
function handleDisablePlatform() {
  if (!confirm('⚠️ تحذير: هذا الإجراء سيعطل المنصة مؤقتاً. هل أنت متأكد؟')) {
    return;
  }

  try {
    // In a real implementation, you would call a disablePlatform API endpoint
    adminSettings.settingsData.maintenanceMode = true;
    if (adminSettings.maintenanceMode) {
      adminSettings.maintenanceMode.checked = true;
    }
    saveSettings();

    showSuccess('تم تعطيل المنصة مؤقتاً. وضع الصيانة مفعّل.');
  } catch (error) {
    console.error('Error disabling platform:', error);
    showError('حدث خطأ في تعطيل المنصة.');
  }
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show loading state
 */
function showLoading(isLoading) {
  const spinner = adminSettings.loadingSpinner;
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
        window.location.href = 'reviews.html';
      } else if (text.includes('الإشعارات')) {
        window.location.href = 'notifications.html';
      } else if (text.includes('الإعدادات')) {
        // Already on settings page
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
  // General settings form
  if (adminSettings.generalForm) {
    adminSettings.generalForm.addEventListener('submit', handleSaveGeneral);
  }

  // Commission form
  if (adminSettings.commissionForm) {
    adminSettings.commissionForm.addEventListener('submit', handleSaveCommission);
  }

  // Preferences form
  if (adminSettings.preferencesForm) {
    adminSettings.preferencesForm.addEventListener('submit', handleSavePreferences);
  }

  // Logo upload
  if (adminSettings.platformLogo) {
    adminSettings.platformLogo.addEventListener('change', handleLogoUpload);
  }

  // Remove logo button
  if (adminSettings.removeLogoBtn) {
    adminSettings.removeLogoBtn.addEventListener('click', removeLogo);
  }

  // Drag and drop
  setupLogoDragAndDrop();

  // Danger zone buttons
  if (adminSettings.clearDataBtn) {
    adminSettings.clearDataBtn.addEventListener('click', handleClearData);
  }
  if (adminSettings.disablePlatformBtn) {
    adminSettings.disablePlatformBtn.addEventListener('click', handleDisablePlatform);
  }

  // Sidebar navigation
  setupSidebarNavigation();

  // Prevent negative values in number inputs
  document.querySelectorAll('input[type="number"]').forEach(input => {
    input.addEventListener('input', function() {
      if (this.value < 0) this.value = 0;
    });
  });

  // Commission validation
  if (adminSettings.sellerCommission) {
    adminSettings.sellerCommission.addEventListener('input', function() {
      if (this.value > 100) this.value = 100;
    });
  }
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize admin settings page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminSettings);
} else {
  initAdminSettings();
}

// Expose public functions
window.VexoraAdminSettings = {
  initAdminSettings,
  loadSettings,
  handleSaveGeneral,
  handleSaveCommission,
  handleSavePreferences,
  handleLogoUpload,
  removeLogo,
  handleClearData,
  handleDisablePlatform,
};