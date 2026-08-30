/**
 * VEXORA — Seller Store Settings Logic
 * Handles updating store information, logo upload, and managing store preferences.
 */

// =============================================
//  DOM References
// =============================================
const storeSettings = {
  // Store info form
  storeForm: document.getElementById('storeForm'),
  storeName: document.getElementById('storeName'),
  storeEmail: document.getElementById('storeEmail'),
  storePhone: document.getElementById('storePhone'),
  storeDescription: document.getElementById('storeDescription'),
  storeAddress: document.getElementById('storeAddress'),
  storeCity: document.getElementById('storeCity'),

  // Logo upload
  logoUpload: document.getElementById('logoUpload'),
  logoPreview: document.getElementById('logoPreview'),
  logoUploadArea: document.getElementById('logoUploadArea'),
  currentLogo: document.getElementById('currentLogo'),
  removeLogoBtn: document.getElementById('removeLogoBtn'),

  // Cover upload
  coverUpload: document.getElementById('coverUpload'),
  coverPreview: document.getElementById('coverPreview'),
  coverUploadArea: document.getElementById('coverUploadArea'),
  currentCover: document.getElementById('currentCover'),
  removeCoverBtn: document.getElementById('removeCoverBtn'),

  // Shipping & payment
  shippingForm: document.getElementById('shippingForm'),
  paymentMethods: document.getElementById('paymentMethods'),
  shippingFee: document.getElementById('shippingFee'),
  processingTime: document.getElementById('processingTime'),

  // Preferences
  preferencesForm: document.getElementById('preferencesForm'),
  instantNotifications: document.getElementById('instantNotifications'),
  autoAcceptOrders: document.getElementById('autoAcceptOrders'),
  showInSearch: document.getElementById('showInSearch'),

  // Buttons
  saveStoreBtn: document.getElementById('saveStoreBtn'),
  saveShippingBtn: document.getElementById('saveShippingBtn'),
  savePreferencesBtn: document.getElementById('savePreferencesBtn'),

  // Loading states
  loadingSpinner: document.getElementById('loadingSpinner'),

  // Data
  sellerId: null,
  sellerData: null,
  logoFile: null,
  coverFile: null,
  logoBase64: null,
  coverBase64: null,
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize store settings page
 */
async function initStoreSettings() {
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

    // Get seller ID and data
    const sellerResult = await getSellerStoreByUser(user.userId);
    if (!sellerResult.success || !sellerResult.data) {
      showError('لم يتم العثور على متجر لهذا البائع.');
      return;
    }

    storeSettings.sellerId = sellerResult.data.SellerID;
    storeSettings.sellerData = sellerResult.data;

    // Fill form with existing data
    fillStoreForm(sellerResult.data);

    // Load seller's current logo and cover
    loadCurrentImages(sellerResult.data);

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing store settings:', error);
    showError('حدث خطأ في تحميل إعدادات المتجر. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  FORM FUNCTIONS
// =============================================

/**
 * Fill store form with existing data
 */
function fillStoreForm(data) {
  if (storeSettings.storeName) {
    storeSettings.storeName.value = data.StoreName || '';
  }

  if (storeSettings.storeEmail) {
    const user = getCurrentUser();
    storeSettings.storeEmail.value = user ? user.email : '';
  }

  if (storeSettings.storePhone) {
    storeSettings.storePhone.value = data.Phone || '';
  }

  if (storeSettings.storeDescription) {
    storeSettings.storeDescription.value = data.Description || '';
  }

  if (storeSettings.storeAddress) {
    storeSettings.storeAddress.value = data.Address || '';
  }

  if (storeSettings.storeCity) {
    storeSettings.storeCity.value = data.City || '';
  }

  // Shipping & payment
  if (storeSettings.shippingFee) {
    storeSettings.shippingFee.value = data.ShippingFee || 85;
  }

  if (storeSettings.processingTime) {
    storeSettings.processingTime.value = data.ProcessingTime || 2;
  }

  // Preferences
  if (storeSettings.instantNotifications) {
    storeSettings.instantNotifications.checked = data.InstantNotifications !== false;
  }
  if (storeSettings.autoAcceptOrders) {
    storeSettings.autoAcceptOrders.checked = data.AutoAcceptOrders === true;
  }
  if (storeSettings.showInSearch) {
    storeSettings.showInSearch.checked = data.ShowInSearch !== false;
  }
}

/**
 * Load current store images
 */
function loadCurrentImages(data) {
  // Logo
  if (storeSettings.currentLogo && data.LogoURL) {
    storeSettings.currentLogo.innerHTML = `
      <img src="${data.LogoURL}" alt="شعار المتجر" style="max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 8px;">
    `;
    storeSettings.currentLogo.style.display = 'block';
    if (storeSettings.removeLogoBtn) {
      storeSettings.removeLogoBtn.style.display = 'inline-block';
    }
  } else if (storeSettings.currentLogo) {
    storeSettings.currentLogo.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: center; height: 100%; color: var(--text-secondary);">
        <i class="fas fa-store" style="font-size: 2rem;"></i>
      </div>
    `;
    storeSettings.currentLogo.style.display = 'block';
    if (storeSettings.removeLogoBtn) {
      storeSettings.removeLogoBtn.style.display = 'none';
    }
  }

  // Cover
  if (storeSettings.currentCover && data.CoverURL) {
    storeSettings.currentCover.innerHTML = `
      <img src="${data.CoverURL}" alt="غلاف المتجر" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px;">
    `;
    storeSettings.currentCover.style.display = 'block';
    if (storeSettings.removeCoverBtn) {
      storeSettings.removeCoverBtn.style.display = 'inline-block';
    }
  } else if (storeSettings.currentCover) {
    storeSettings.currentCover.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: center; height: 100%; color: var(--text-secondary);">
        <i class="fas fa-image" style="font-size: 2rem;"></i>
      </div>
    `;
    storeSettings.currentCover.style.display = 'block';
    if (storeSettings.removeCoverBtn) {
      storeSettings.removeCoverBtn.style.display = 'none';
    }
  }
}

// =============================================
//  IMAGE HANDLING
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

  // Store file for later upload
  storeSettings.logoFile = file;

  const reader = new FileReader();
  reader.onload = function(event) {
    const imgData = event.target.result;
    storeSettings.logoBase64 = imgData;

    // Update preview
    if (storeSettings.logoPreview) {
      storeSettings.logoPreview.innerHTML = `
        <img src="${imgData}" alt="شعار المتجر" style="max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 8px;">
      `;
      storeSettings.logoPreview.style.display = 'block';
    }

    // Hide current logo
    if (storeSettings.currentLogo) {
      storeSettings.currentLogo.style.display = 'none';
    }

    showSuccess('تم تحميل الشعار بنجاح.');
  };

  reader.readAsDataURL(file);

  // Reset file input
  e.target.value = '';
}

/**
 * Handle cover upload
 */
function handleCoverUpload(e) {
  const files = e.target.files;
  if (!files || files.length === 0) return;

  const file = files[0];
  if (!file.type.startsWith('image/')) {
    showError('يرجى اختيار ملف صورة صالح.');
    return;
  }

  // Store file for later upload
  storeSettings.coverFile = file;

  const reader = new FileReader();
  reader.onload = function(event) {
    const imgData = event.target.result;
    storeSettings.coverBase64 = imgData;

    // Update preview
    if (storeSettings.coverPreview) {
      storeSettings.coverPreview.innerHTML = `
        <img src="${imgData}" alt="غلاف المتجر" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px;">
      `;
      storeSettings.coverPreview.style.display = 'block';
    }

    // Hide current cover
    if (storeSettings.currentCover) {
      storeSettings.currentCover.style.display = 'none';
    }

    showSuccess('تم تحميل الغلاف بنجاح.');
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

  storeSettings.logoFile = null;
  storeSettings.logoBase64 = null;

  // Reset preview
  if (storeSettings.logoPreview) {
    storeSettings.logoPreview.innerHTML = '';
    storeSettings.logoPreview.style.display = 'none';
  }

  // Show current logo again
  if (storeSettings.currentLogo && storeSettings.sellerData) {
    loadCurrentImages(storeSettings.sellerData);
  }

  showSuccess('تم إزالة الشعار.');
}

/**
 * Remove cover
 */
function removeCover() {
  if (!confirm('هل أنت متأكد من إزالة الغلاف؟')) {
    return;
  }

  storeSettings.coverFile = null;
  storeSettings.coverBase64 = null;

  // Reset preview
  if (storeSettings.coverPreview) {
    storeSettings.coverPreview.innerHTML = '';
    storeSettings.coverPreview.style.display = 'none';
  }

  // Show current cover again
  if (storeSettings.currentCover && storeSettings.sellerData) {
    loadCurrentImages(storeSettings.sellerData);
  }

  showSuccess('تم إزالة الغلاف.');
}

/**
 * Setup drag and drop for logo
 */
function setupLogoDragAndDrop() {
  const area = storeSettings.logoUploadArea;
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
      if (storeSettings.logoUpload) {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(files[0]);
        storeSettings.logoUpload.files = dataTransfer.files;
        handleLogoUpload({ target: storeSettings.logoUpload });
      }
    }
  });

  area.addEventListener('click', function() {
    if (storeSettings.logoUpload) {
      storeSettings.logoUpload.click();
    }
  });
}

/**
 * Setup drag and drop for cover
 */
function setupCoverDragAndDrop() {
  const area = storeSettings.coverUploadArea;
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
      if (storeSettings.coverUpload) {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(files[0]);
        storeSettings.coverUpload.files = dataTransfer.files;
        handleCoverUpload({ target: storeSettings.coverUpload });
      }
    }
  });

  area.addEventListener('click', function() {
    if (storeSettings.coverUpload) {
      storeSettings.coverUpload.click();
    }
  });
}

// =============================================
//  FORM SUBMISSION
// =============================================

/**
 * Handle store info update
 */
async function handleStoreUpdate(e) {
  if (e) e.preventDefault();

  const storeName = storeSettings.storeName ? storeSettings.storeName.value.trim() : '';
  const description = storeSettings.storeDescription ? storeSettings.storeDescription.value.trim() : '';
  const phone = storeSettings.storePhone ? storeSettings.storePhone.value.trim() : '';
  const address = storeSettings.storeAddress ? storeSettings.storeAddress.value.trim() : '';
  const city = storeSettings.storeCity ? storeSettings.storeCity.value.trim() : '';

  if (!storeName) {
    showError('يرجى إدخال اسم المتجر.');
    return;
  }

  const btn = storeSettings.saveStoreBtn;
  const originalText = btn ? btn.innerHTML : '';

  try {
    if (btn) {
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...';
      btn.disabled = true;
    }

    // Prepare update data
    const updateData = {
      sellerId: storeSettings.sellerId,
      storeName: storeName,
      description: description,
      phone: phone,
      address: address,
      city: city,
    };

    // Add logo if uploaded
    if (storeSettings.logoBase64) {
      updateData.logoBase64 = storeSettings.logoBase64;
    }

    // Add cover if uploaded
    if (storeSettings.coverBase64) {
      updateData.coverBase64 = storeSettings.coverBase64;
    }

    const result = await updateStoreSettings(updateData);

    if (result.success) {
      showSuccess('تم تحديث معلومات المتجر بنجاح!');

      // Reload seller data
      const sellerResult = await getSellerStoreByUser(getCurrentUser().userId);
      if (sellerResult.success && sellerResult.data) {
        storeSettings.sellerData = sellerResult.data;
        loadCurrentImages(sellerResult.data);
        // Reset previews
        if (storeSettings.logoPreview) {
          storeSettings.logoPreview.innerHTML = '';
          storeSettings.logoPreview.style.display = 'none';
        }
        if (storeSettings.coverPreview) {
          storeSettings.coverPreview.innerHTML = '';
          storeSettings.coverPreview.style.display = 'none';
        }
        storeSettings.logoBase64 = null;
        storeSettings.coverBase64 = null;
        storeSettings.logoFile = null;
        storeSettings.coverFile = null;
      }
    } else {
      showError(result.message || 'فشل تحديث معلومات المتجر.');
    }
  } catch (error) {
    console.error('Error updating store:', error);
    showError('حدث خطأ في تحديث معلومات المتجر.');
  } finally {
    if (btn) {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  }
}

/**
 * Handle shipping settings update
 */
async function handleShippingUpdate(e) {
  if (e) e.preventDefault();

  const shippingFee = storeSettings.shippingFee ? parseFloat(storeSettings.shippingFee.value) || 85 : 85;
  const processingTime = storeSettings.processingTime ? parseInt(storeSettings.processingTime.value) || 2 : 2;

  if (shippingFee < 0) {
    showError('يرجى إدخال رسوم توصيل صحيحة.');
    return;
  }

  if (processingTime < 1) {
    showError('يرجى إدخال وقت تجهيز صحيح.');
    return;
  }

  const btn = storeSettings.saveShippingBtn;
  const originalText = btn ? btn.innerHTML : '';

  try {
    if (btn) {
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...';
      btn.disabled = true;
    }

    const updateData = {
      sellerId: storeSettings.sellerId,
      shippingFee: shippingFee,
      processingTime: processingTime,
    };

    const result = await updateStoreSettings(updateData);

    if (result.success) {
      showSuccess('تم تحديث إعدادات الشحن بنجاح!');
    } else {
      showError(result.message || 'فشل تحديث إعدادات الشحن.');
    }
  } catch (error) {
    console.error('Error updating shipping settings:', error);
    showError('حدث خطأ في تحديث إعدادات الشحن.');
  } finally {
    if (btn) {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  }
}

/**
 * Handle preferences update
 */
async function handlePreferencesUpdate(e) {
  if (e) e.preventDefault();

  const instantNotifications = storeSettings.instantNotifications ? storeSettings.instantNotifications.checked : true;
  const autoAcceptOrders = storeSettings.autoAcceptOrders ? storeSettings.autoAcceptOrders.checked : false;
  const showInSearch = storeSettings.showInSearch ? storeSettings.showInSearch.checked : true;

  const btn = storeSettings.savePreferencesBtn;
  const originalText = btn ? btn.innerHTML : '';

  try {
    if (btn) {
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...';
      btn.disabled = true;
    }

    const updateData = {
      sellerId: storeSettings.sellerId,
      instantNotifications: instantNotifications,
      autoAcceptOrders: autoAcceptOrders,
      showInSearch: showInSearch,
    };

    const result = await updateStoreSettings(updateData);

    if (result.success) {
      showSuccess('تم تحديث التفضيلات بنجاح!');
    } else {
      showError(result.message || 'فشل تحديث التفضيلات.');
    }
  } catch (error) {
    console.error('Error updating preferences:', error);
    showError('حدث خطأ في تحديث التفضيلات.');
  } finally {
    if (btn) {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  }
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show loading state
 */
function showLoading(isLoading) {
  const spinner = storeSettings.loadingSpinner;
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
        window.location.href = 'customers.html';
      } else if (text.includes('إعدادات المتجر')) {
        // Already on store settings page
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
  // Store info form
  if (storeSettings.storeForm) {
    storeSettings.storeForm.addEventListener('submit', handleStoreUpdate);
  }

  // Shipping form
  if (storeSettings.shippingForm) {
    storeSettings.shippingForm.addEventListener('submit', handleShippingUpdate);
  }

  // Preferences form
  if (storeSettings.preferencesForm) {
    storeSettings.preferencesForm.addEventListener('submit', handlePreferencesUpdate);
  }

  // Logo upload
  if (storeSettings.logoUpload) {
    storeSettings.logoUpload.addEventListener('change', handleLogoUpload);
  }

  // Cover upload
  if (storeSettings.coverUpload) {
    storeSettings.coverUpload.addEventListener('change', handleCoverUpload);
  }

  // Remove logo button
  if (storeSettings.removeLogoBtn) {
    storeSettings.removeLogoBtn.addEventListener('click', removeLogo);
  }

  // Remove cover button
  if (storeSettings.removeCoverBtn) {
    storeSettings.removeCoverBtn.addEventListener('click', removeCover);
  }

  // Drag and drop
  setupLogoDragAndDrop();
  setupCoverDragAndDrop();

  // Sidebar navigation
  setupSidebarNavigation();

  // Prevent negative values in shipping fee
  if (storeSettings.shippingFee) {
    storeSettings.shippingFee.addEventListener('input', function() {
      if (this.value < 0) this.value = 0;
    });
  }
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize store settings page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initStoreSettings);
} else {
  initStoreSettings();
}

// Expose public functions
window.VexoraStoreSettings = {
  initStoreSettings,
  handleStoreUpdate,
  handleShippingUpdate,
  handlePreferencesUpdate,
  handleLogoUpload,
  handleCoverUpload,
  removeLogo,
  removeCover,
};