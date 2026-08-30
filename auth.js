/**
 * VEXORA — Authentication Module
 * Handles login, registration, role selection, and session management.
 * Uses the centralized API_URL from config.js and API functions from api.js.
 */

// =============================================
//  DOM References (cached)
// =============================================
const auth = {
  // Login form elements
  loginForm: document.getElementById('loginForm'),
  loginEmail: document.getElementById('loginEmail'),
  loginPassword: document.getElementById('loginPassword'),
  loginError: document.getElementById('loginError'),
  loginBtn: document.getElementById('loginBtn'),

  // Register form elements
  registerForm: document.getElementById('registerForm'),
  registerFirstName: document.getElementById('registerFirstName'),
  registerLastName: document.getElementById('registerLastName'),
  registerEmail: document.getElementById('registerEmail'),
  registerPhone: document.getElementById('registerPhone'),
  registerPassword: document.getElementById('registerPassword'),
  registerConfirmPassword: document.getElementById('registerConfirmPassword'),
  registerStoreName: document.getElementById('registerStoreName'),
  registerStoreNameGroup: document.getElementById('storeNameGroup'),
  registerError: document.getElementById('registerError'),
  registerBtn: document.getElementById('registerBtn'),

  // Role selector
  roleCards: document.querySelectorAll('.role-card'),
  selectedRole: 'buyer',

  // Logout
  logoutBtn: document.getElementById('logoutBtn'),

  // Session
  currentUser: null,
  isAuthenticated: false,
};

// =============================================
//  ROLE SELECTION
// =============================================

/**
 * Initialize role selection on registration page
 */
function initRoleSelection() {
  if (!auth.roleCards.length) return;

  auth.roleCards.forEach(function(card) {
    card.addEventListener('click', function() {
      // Remove active class from all cards
      auth.roleCards.forEach(function(c) {
        c.classList.remove('active');
      });

      // Add active class to clicked card
      this.classList.add('active');

      // Store selected role
      auth.selectedRole = this.dataset.role;

      // Show/hide store name field for seller
      if (auth.selectedRole === 'seller') {
        if (auth.registerStoreNameGroup) {
          auth.registerStoreNameGroup.style.display = 'block';
        }
      } else {
        if (auth.registerStoreNameGroup) {
          auth.registerStoreNameGroup.style.display = 'none';
        }
      }

      // Subtle feedback animation
      this.style.transform = 'scale(0.97)';
      setTimeout(function() {
        this.style.transform = '';
      }.bind(this), 120);
    });
  });
}

// =============================================
//  AUTHENTICATION FUNCTIONS
// =============================================

/**
 * Handle user login
 */
async function handleLogin(e) {
  e.preventDefault();

  const email = auth.loginEmail ? auth.loginEmail.value.trim() : '';
  const password = auth.loginPassword ? auth.loginPassword.value.trim() : '';

  // Validate inputs
  if (!email || !password) {
    showAuthError(auth.loginError, 'يرجى إدخال البريد الإلكتروني وكلمة المرور.');
    return;
  }

  // Show loading state
  setButtonLoading(auth.loginBtn, true);

  try {
    const result = await login(email, password);

    if (result.success) {
      // Store user session
      auth.currentUser = result.data.user;
      auth.isAuthenticated = true;

      // Save to localStorage for persistence
      saveSession(auth.currentUser);

      // Redirect based on role
      redirectUser(auth.currentUser.role);

      showAuthSuccess('تم تسجيل الدخول بنجاح!');
    } else {
      showAuthError(auth.loginError, result.message || 'فشل تسجيل الدخول. يرجى المحاولة مرة أخرى.');
    }
  } catch (error) {
    console.error('Login error:', error);
    showAuthError(auth.loginError, 'حدث خطأ في الاتصال بالخادم. يرجى المحاولة مرة أخرى.');
  } finally {
    setButtonLoading(auth.loginBtn, false);
  }
}

/**
 * Handle user registration
 */
async function handleRegister(e) {
  e.preventDefault();

  const firstName = auth.registerFirstName ? auth.registerFirstName.value.trim() : '';
  const lastName = auth.registerLastName ? auth.registerLastName.value.trim() : '';
  const email = auth.registerEmail ? auth.registerEmail.value.trim() : '';
  const phone = auth.registerPhone ? auth.registerPhone.value.trim() : '';
  const password = auth.registerPassword ? auth.registerPassword.value : '';
  const confirmPassword = auth.registerConfirmPassword ? auth.registerConfirmPassword.value : '';
  const storeName = auth.registerStoreName ? auth.registerStoreName.value.trim() : '';

  // Validate inputs
  if (!firstName || !lastName || !email || !password || !confirmPassword) {
    showAuthError(auth.registerError, 'يرجى ملء جميع الحقول المطلوبة.');
    return;
  }

  if (password.length < 6) {
    showAuthError(auth.registerError, 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
    return;
  }

  if (password !== confirmPassword) {
    showAuthError(auth.registerError, 'كلمة المرور وتأكيدها غير متطابقين.');
    return;
  }

  if (auth.selectedRole === 'seller' && !storeName) {
    showAuthError(auth.registerError, 'يرجى إدخال اسم المتجر للبائع.');
    return;
  }

  // Show loading state
  setButtonLoading(auth.registerBtn, true);

  try {
    const userData = {
      email: email,
      password: password,
      role: auth.selectedRole.toUpperCase(),
      fullName: firstName + ' ' + lastName,
      phone: phone,
      storeName: storeName,
      description: 'Welcome to my VEXORA store!',
    };

    const result = await register(userData);

    if (result.success) {
      showAuthSuccess('تم إنشاء الحساب بنجاح!');

      // Auto-login after registration
      const loginResult = await login(email, password);

      if (loginResult.success) {
        auth.currentUser = loginResult.data.user;
        auth.isAuthenticated = true;
        saveSession(auth.currentUser);
        redirectUser(auth.currentUser.role);
      } else {
        // If auto-login fails, redirect to login page
        setTimeout(function() {
          window.location.href = 'login.html';
        }, 1500);
      }
    } else {
      showAuthError(auth.registerError, result.message || 'فشل إنشاء الحساب. يرجى المحاولة مرة أخرى.');
    }
  } catch (error) {
    console.error('Registration error:', error);
    showAuthError(auth.registerError, 'حدث خطأ في الاتصال بالخادم. يرجى المحاولة مرة أخرى.');
  } finally {
    setButtonLoading(auth.registerBtn, false);
  }
}

/**
 * Handle user logout
 */
function handleLogout(e) {
  if (e) e.preventDefault();

  // Clear session
  auth.currentUser = null;
  auth.isAuthenticated = false;
  clearSession();

  // Redirect to home page
  window.location.href = 'index.html';
}

// =============================================
//  SESSION MANAGEMENT
// =============================================

/**
 * Save user session to localStorage
 */
function saveSession(user) {
  try {
    const sessionData = {
      user: user,
      timestamp: new Date().getTime(),
    };
    localStorage.setItem('vexora_session', JSON.stringify(sessionData));
  } catch (e) {
    console.warn('Could not save session:', e);
  }
}

/**
 * Load user session from localStorage
 */
function loadSession() {
  try {
    const sessionData = localStorage.getItem('vexora_session');
    if (!sessionData) return null;

    const parsed = JSON.parse(sessionData);
    // Check if session is still valid (e.g., not older than 7 days)
    const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
    if (Date.now() - parsed.timestamp > maxAge) {
      clearSession();
      return null;
    }

    return parsed.user;
  } catch (e) {
    console.warn('Could not load session:', e);
    return null;
  }
}

/**
 * Clear user session
 */
function clearSession() {
  try {
    localStorage.removeItem('vexora_session');
  } catch (e) {
    console.warn('Could not clear session:', e);
  }
}

/**
 * Check if user is authenticated
 */
function isAuthenticated() {
  const user = loadSession();
  return user !== null;
}

/**
 * Get current user from session
 */
function getCurrentUser() {
  return loadSession();
}

// =============================================
//  REDIRECTION
// =============================================

/**
 * Redirect user based on role
 */
function redirectUser(role) {
  var redirectMap = {
    'ADMIN': 'admin/dashboard.html',
    'SELLER': 'seller/dashboard.html',
    'BUYER': 'index.html',
  };

  var url = redirectMap[role] || 'index.html';
  window.location.href = url;
}

/**
 * Redirect unauthenticated users to login
 */
function requireAuth() {
  if (!isAuthenticated()) {
    window.location.href = 'login.html';
    return false;
  }
  return true;
}

/**
 * Redirect authenticated users based on role
 */
function redirectIfAuthenticated() {
  const user = getCurrentUser();
  if (user) {
    redirectUser(user.role);
    return true;
  }
  return false;
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show error message
 */
function showAuthError(element, message) {
  if (!element) return;

  element.textContent = message;
  element.style.display = 'block';
  element.style.color = 'var(--error, #EF4444)';

  // Auto-hide after 5 seconds
  clearTimeout(element._hideTimer);
  element._hideTimer = setTimeout(function() {
    element.style.display = 'none';
  }, 5000);
}

/**
 * Show success message (temporary)
 */
function showAuthSuccess(message) {
  // Create a temporary success toast
  var toast = document.createElement('div');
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

  // Remove after 3 seconds
  setTimeout(function() {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s';
    setTimeout(function() {
      if (toast.parentNode) toast.remove();
    }, 300);
  }, 3000);
}

/**
 * Set button loading state
 */
function setButtonLoading(btn, isLoading) {
  if (!btn) return;

  if (isLoading) {
    btn._originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري المعالجة...';
  } else {
    btn.disabled = false;
    if (btn._originalText) {
      btn.innerHTML = btn._originalText;
    }
  }
}

/**
 * Inject slideUp animation for toast
 */
function injectToastAnimation() {
  var style = document.createElement('style');
  style.textContent = `
    @keyframes slideUp {
      from {
        transform: translateY(40px);
        opacity: 0;
      }
      to {
        transform: translateY(0);
        opacity: 1;
      }
    }
  `;
  document.head.appendChild(style);
}

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize auth module
 */
function initAuth() {
  // Inject toast animation
  injectToastAnimation();

  // Initialize role selection
  initRoleSelection();

  // Bind login form
  if (auth.loginForm) {
    auth.loginForm.addEventListener('submit', handleLogin);
  }

  // Bind register form
  if (auth.registerForm) {
    auth.registerForm.addEventListener('submit', handleRegister);
  }

  // Bind logout button
  if (auth.logoutBtn) {
    auth.logoutBtn.addEventListener('click', handleLogout);
  }

  // Check for existing session
  const user = loadSession();
  if (user) {
    auth.currentUser = user;
    auth.isAuthenticated = true;
  }

  // Auto-redirect if already logged in (on login/register pages)
  const isLoginPage = window.location.pathname.includes('login.html');
  const isRegisterPage = window.location.pathname.includes('register.html');

  if ((isLoginPage || isRegisterPage) && isAuthenticated()) {
    redirectIfAuthenticated();
  }
}

// =============================================
//  EXPOSE PUBLIC API
// =============================================

// When DOM is ready, initialize auth
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAuth);
} else {
  initAuth();
}

// Public API (available globally)
window.VexoraAuth = {
  login: handleLogin,
  register: handleRegister,
  logout: handleLogout,
  isAuthenticated: isAuthenticated,
  getCurrentUser: getCurrentUser,
  requireAuth: requireAuth,
  redirectIfAuthenticated: redirectIfAuthenticated,
};