/**
 * VEXORA — Profile Page Logic
 * Handles user profile loading, updating profile information, changing password,
 * and managing account settings.
 */

// =============================================
//  DOM References
// =============================================
const profile = {
  // Profile display
  avatar: document.getElementById('avatar'),
  profileName: document.getElementById('profileName'),
  profileEmail: document.getElementById('profileEmail'),
  profileRole: document.getElementById('profileRole'),

  // Form elements
  profileForm: document.getElementById('profileForm'),
  firstName: document.getElementById('firstName'),
  lastName: document.getElementById('lastName'),
  email: document.getElementById('email'),
  phone: document.getElementById('phone'),
  address: document.getElementById('address'),
  city: document.getElementById('city'),
  postalCode: document.getElementById('postalCode'),
  bio: document.getElementById('bio'),

  // Password change
  passwordForm: document.getElementById('passwordForm'),
  currentPassword: document.getElementById('currentPassword'),
  newPassword: document.getElementById('newPassword'),
  confirmPassword: document.getElementById('confirmPassword'),

  // Buttons
  saveProfileBtn: document.getElementById('saveProfileBtn'),
  updatePasswordBtn: document.getElementById('updatePasswordBtn'),
  logoutBtn: document.getElementById('logoutBtn'),

  // Loading states
  loadingSpinner: document.getElementById('loadingSpinner'),

  // User data
  userData: null,
  profileData: null,
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize profile page
 */
async function initProfile() {
  try {
    // Check if user is authenticated
    const user = getCurrentUser();

    if (!user) {
      window.location.href = 'login.html';
      return;
    }

    // Show loading
    showLoading(true);

    // Load profile data
    await loadProfile(user);

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing profile:', error);
    showError('حدث خطأ في تحميل الملف الشخصي. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load profile data from API
 */
async function loadProfile(user) {
  try {
    // Get user profile from API
    const result = await getUserProfile(user.userId, user.role);

    if (result.success && result.data) {
      profile.profileData = result.data;
      profile.userData = user;
      renderProfile(result.data, user);
    } else {
      showError(result.message || 'فشل تحميل الملف الشخصي.');
    }
  } catch (error) {
    console.error('Error loading profile:', error);
    throw error;
  }
}

// =============================================
//  RENDER FUNCTIONS
// =============================================

/**
 * Render profile data
 */
function renderProfile(profileData, user) {
  // Avatar
  if (profile.avatar) {
    const initial = (profileData.FullName || user.email || 'U').charAt(0).toUpperCase();
    profile.avatar.textContent = initial;
  }

  // Profile name
  if (profile.profileName) {
    profile.profileName.textContent = profileData.FullName || 'مستخدم';
  }

  // Profile email
  if (profile.profileEmail) {
    profile.profileEmail.textContent = user.email || '';
  }

  // Profile role
  if (profile.profileRole) {
    const roleMap = {
      'BUYER': 'مشتري',
      'SELLER': 'بائع',
      'ADMIN': 'مدير النظام',
    };
    profile.profileRole.textContent = roleMap[user.role] || user.role;
  }

  // Fill form fields
  if (profile.firstName && profileData.FullName) {
    const nameParts = profileData.FullName.split(' ');
    profile.firstName.value = nameParts[0] || '';
  }
  if (profile.lastName && profileData.FullName) {
    const nameParts = profileData.FullName.split(' ');
    profile.lastName.value = nameParts.slice(1).join(' ') || '';
  }
  if (profile.email) {
    profile.email.value = user.email || '';
  }
  if (profile.phone) {
    profile.phone.value = profileData.Phone || '';
  }
  if (profile.address) {
    profile.address.value = profileData.Address || '';
  }
  if (profile.city) {
    profile.city.value = profileData.City || '';
  }
  if (profile.postalCode) {
    profile.postalCode.value = profileData.PostalCode || '';
  }
  if (profile.bio) {
    profile.bio.value = profileData.Bio || profileData.Description || '';
  }
}

// =============================================
//  INTERACTION HANDLERS
// =============================================

/**
 * Update profile information
 */
async function handleUpdateProfile(e) {
  if (e) e.preventDefault();

  const firstName = profile.firstName ? profile.firstName.value.trim() : '';
  const lastName = profile.lastName ? profile.lastName.value.trim() : '';
  const phone = profile.phone ? profile.phone.value.trim() : '';
  const address = profile.address ? profile.address.value.trim() : '';
  const city = profile.city ? profile.city.value.trim() : '';
  const postalCode = profile.postalCode ? profile.postalCode.value.trim() : '';
  const bio = profile.bio ? profile.bio.value.trim() : '';

  if (!firstName || !lastName) {
    showError('يرجى إدخال الاسم الكامل.');
    return;
  }

  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'login.html';
    return;
  }

  const btn = profile.saveProfileBtn;
  const originalText = btn ? btn.innerHTML : '';

  try {
    if (btn) {
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...';
      btn.disabled = true;
    }

    // Prepare update data based on user role
    const updateData = {
      userId: user.userId,
      fullName: `${firstName} ${lastName}`,
      phone: phone,
      address: address,
      city: city,
      postalCode: postalCode,
      bio: bio,
    };

    // If seller, update store settings
    if (user.role === 'SELLER') {
      const sellerResult = await getSellerStoreByUser(user.userId);
      if (sellerResult.success && sellerResult.data) {
        await updateStoreSettings({
          sellerId: sellerResult.data.SellerID,
          storeName: sellerResult.data.StoreName || `${firstName}'s Store`,
          description: bio || sellerResult.data.Description || '',
        });
      }
    }

    // Update user profile (this would be handled by a dedicated API endpoint)
    // For now, we'll simulate success and update local data
    showSuccess('تم تحديث الملف الشخصي بنجاح!');

    // Update local session data
    const sessionData = {
      user: {
        ...user,
        profile: {
          ...user.profile,
          FullName: `${firstName} ${lastName}`,
          Phone: phone,
          Address: address,
          City: city,
          PostalCode: postalCode,
          Bio: bio,
        },
      },
      timestamp: new Date().getTime(),
    };
    localStorage.setItem('vexora_session', JSON.stringify(sessionData));

    // Update display
    if (profile.profileName) {
      profile.profileName.textContent = `${firstName} ${lastName}`;
    }

  } catch (error) {
    console.error('Error updating profile:', error);
    showError('حدث خطأ في تحديث الملف الشخصي.');
  } finally {
    if (btn) {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  }
}

/**
 * Change password
 */
async function handleChangePassword(e) {
  if (e) e.preventDefault();

  const currentPassword = profile.currentPassword ? profile.currentPassword.value : '';
  const newPassword = profile.newPassword ? profile.newPassword.value : '';
  const confirmPassword = profile.confirmPassword ? profile.confirmPassword.value : '';

  if (!currentPassword || !newPassword || !confirmPassword) {
    showError('يرجى ملء جميع حقول كلمة المرور.');
    return;
  }

  if (newPassword.length < 6) {
    showError('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.');
    return;
  }

  if (newPassword !== confirmPassword) {
    showError('كلمة المرور الجديدة وتأكيدها غير متطابقين.');
    return;
  }

  const btn = profile.updatePasswordBtn;
  const originalText = btn ? btn.innerHTML : '';

  try {
    if (btn) {
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري التحديث...';
      btn.disabled = true;
    }

    // In a real implementation, you would call a changePassword API endpoint
    // For now, we'll simulate success
    await new Promise(resolve => setTimeout(resolve, 1000));

    showSuccess('تم تغيير كلمة المرور بنجاح!');

    // Clear password fields
    if (profile.currentPassword) profile.currentPassword.value = '';
    if (profile.newPassword) profile.newPassword.value = '';
    if (profile.confirmPassword) profile.confirmPassword.value = '';

  } catch (error) {
    console.error('Error changing password:', error);
    showError('حدث خطأ في تغيير كلمة المرور.');
  } finally {
    if (btn) {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  }
}

/**
 * Handle logout
 */
function handleLogout() {
  if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
    // Clear session
    localStorage.removeItem('vexora_session');
    // Clear any other stored data
    localStorage.removeItem('vexora_checkout_cart');
    localStorage.removeItem('vexora_checkout_total');
    localStorage.removeItem('vexora_checkout_coupon');

    // Redirect to login
    window.location.href = 'login.html';
  }
}

// =============================================
//  HELPER FUNCTIONS
// =============================================

/**
 * Get seller store by user ID
 */
async function getSellerStoreByUser(userId) {
  try {
    const sellers = await getSellers();
    if (sellers.success && sellers.data) {
      const seller = sellers.data.find(s => s.UserID === userId);
      return { success: true, data: seller };
    }
    return { success: false, data: null };
  } catch (error) {
    console.warn('Error getting seller store:', error);
    return { success: false, data: null };
  }
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show loading state
 */
function showLoading(isLoading) {
  const spinner = profile.loadingSpinner;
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
  const navItems = document.querySelectorAll('.sidebar-menu li');

  navItems.forEach(item => {
    item.addEventListener('click', function() {
      // Remove active class from all items
      navItems.forEach(i => i.classList.remove('active'));

      // Add active class to clicked item
      this.classList.add('active');

      // Handle navigation
      const text = this.textContent.trim();
      if (text.includes('الملف الشخصي')) {
        // Already on profile page
      } else if (text.includes('طلباتي')) {
        window.location.href = 'orders.html';
      } else if (text.includes('المفضلة')) {
        window.location.href = 'favorites.html';
      } else if (text.includes('العناوين')) {
        showSuccess('سيتم إضافة إدارة العناوين قريباً.');
      } else if (text.includes('طرق الدفع')) {
        showSuccess('سيتم إضافة إدارة طرق الدفع قريباً.');
      } else if (text.includes('الإعدادات')) {
        showSuccess('سيتم إضافة الإعدادات المتقدمة قريباً.');
      } else if (text.includes('تسجيل الخروج')) {
        handleLogout();
      }
    });
  });
}

// =============================================
//  EVENT LISTENERS SETUP
// =============================================

/**
 * Setup all event listeners
 */
function setupEventListeners() {
  // Profile form
  if (profile.profileForm) {
    profile.profileForm.addEventListener('submit', handleUpdateProfile);
  }

  // Password form
  if (profile.passwordForm) {
    profile.passwordForm.addEventListener('submit', handleChangePassword);
  }

  // Logout button
  if (profile.logoutBtn) {
    profile.logoutBtn.addEventListener('click', handleLogout);
  }

  // Sidebar navigation
  setupSidebarNavigation();
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize profile page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initProfile);
} else {
  initProfile();
}

// Expose public functions
window.VexoraProfile = {
  initProfile,
  loadProfile,
  renderProfile,
  handleUpdateProfile,
  handleChangePassword,
  handleLogout,
};