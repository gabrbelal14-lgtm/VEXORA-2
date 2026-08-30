/**
 * VEXORA — Checkout Page Logic
 * Handles order form, payment methods, order summary, and order submission.
 */

// =============================================
//  DOM References
// =============================================
const checkout = {
  // Form elements
  checkoutForm: document.getElementById('checkoutForm'),
  firstName: document.getElementById('firstName'),
  lastName: document.getElementById('lastName'),
  email: document.getElementById('email'),
  phone: document.getElementById('phone'),
  address: document.getElementById('address'),
  city: document.getElementById('city'),
  postalCode: document.getElementById('postalCode'),
  notes: document.getElementById('notes'),

  // Payment methods
  paymentMethods: document.querySelectorAll('.payment-method'),
  selectedPayment: 'cod',

  // Order summary
  orderItemsContainer: document.getElementById('orderItemsContainer'),
  orderSubtotal: document.getElementById('orderSubtotal'),
  orderShipping: document.getElementById('orderShipping'),
  orderDiscount: document.getElementById('orderDiscount'),
  orderTotal: document.getElementById('orderTotal'),

  // Buttons
  placeOrderBtn: document.getElementById('placeOrderBtn'),

  // Cart data
  cartItems: [],
  subtotal: 0,
  shipping: 0,
  discount: 0,
  total: 0,
  appliedCoupon: null,
  shippingCost: 85,
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize checkout page
 */
async function initCheckout() {
  try {
    // Check if user is authenticated
    const user = getCurrentUser();

    if (!user) {
      window.location.href = 'login.html';
      return;
    }

    // Load cart data from localStorage (set by cart.js)
    loadCartData();

    // Pre-fill user information if available
    preFillUserInfo(user);

    // Render order summary
    renderOrderSummary();

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing checkout:', error);
    showError('حدث خطأ في تحميل صفحة الدفع. يرجى المحاولة مرة أخرى.');
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load cart data from localStorage
 */
function loadCartData() {
  try {
    const cartData = localStorage.getItem('vexora_checkout_cart');
    const totalData = localStorage.getItem('vexora_checkout_total');

    if (cartData) {
      checkout.cartItems = JSON.parse(cartData);
    } else {
      // If no cart data, try to load from API
      loadCartFromAPI();
      return;
    }

    // Calculate totals from cart items
    calculateTotals();

  } catch (error) {
    console.warn('Could not load cart data from localStorage:', error);
    // Try to load from API as fallback
    loadCartFromAPI();
  }
}

/**
 * Load cart from API as fallback
 */
async function loadCartFromAPI() {
  try {
    const user = getCurrentUser();
    if (!user) return;

    const result = await getCart(user.userId);
    if (result.success && result.data) {
      checkout.cartItems = result.data;
      calculateTotals();

      // Save to localStorage for future use
      localStorage.setItem('vexora_checkout_cart', JSON.stringify(checkout.cartItems));
      localStorage.setItem('vexora_checkout_total', checkout.total.toString());

      // Re-render
      renderOrderSummary();
    }
  } catch (error) {
    console.warn('Could not load cart from API:', error);
  }
}

/**
 * Calculate order totals
 */
function calculateTotals() {
  let subtotal = 0;

  checkout.cartItems.forEach(item => {
    const product = item.product || {};
    const price = parseFloat(item.Price) || parseFloat(product.Price) || 0;
    const quantity = parseInt(item.Quantity) || 1;
    subtotal += price * quantity;
  });

  checkout.subtotal = subtotal;

  // Calculate shipping (free for orders over 500 EGP)
  checkout.shipping = subtotal > 500 ? 0 : checkout.shippingCost;

  // Apply coupon discount if any
  checkout.discount = 0;
  const couponData = localStorage.getItem('vexora_checkout_coupon');
  if (couponData) {
    try {
      const coupon = JSON.parse(couponData);
      if (coupon && coupon.discount) {
        checkout.discount = subtotal * (coupon.discount / 100);
        if (coupon.maxDiscount && checkout.discount > coupon.maxDiscount) {
          checkout.discount = coupon.maxDiscount;
        }
        checkout.appliedCoupon = coupon;
      }
    } catch (e) {
      // Ignore
    }
  }

  checkout.total = subtotal + checkout.shipping - checkout.discount;
}

/**
 * Pre-fill user information
 */
function preFillUserInfo(user) {
  try {
    // Get user profile data
    const userData = user.profile || {};

    if (checkout.firstName && userData.FullName) {
      const nameParts = userData.FullName.split(' ');
      checkout.firstName.value = nameParts[0] || '';
      if (checkout.lastName) {
        checkout.lastName.value = nameParts.slice(1).join(' ') || '';
      }
    }

    if (checkout.email) {
      checkout.email.value = user.email || '';
    }

    if (checkout.phone) {
      checkout.phone.value = userData.Phone || '';
    }

    if (checkout.address) {
      checkout.address.value = userData.Address || '';
    }

  } catch (error) {
    console.warn('Could not pre-fill user info:', error);
  }
}

// =============================================
//  RENDER FUNCTIONS
// =============================================

/**
 * Render order summary
 */
function renderOrderSummary() {
  const container = checkout.orderItemsContainer;
  if (!container) return;

  // Render order items
  if (checkout.cartItems.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 20px; color: var(--text-secondary);">
        <p>لا توجد منتجات في سلة التسوق.</p>
        <a href="products.html" style="color: var(--primary); font-weight: 700;">استكشاف المنتجات</a>
      </div>
    `;
    return;
  }

  let html = '';
  checkout.cartItems.forEach(item => {
    const product = item.product || {};
    const price = parseFloat(item.Price) || parseFloat(product.Price) || 0;
    const quantity = parseInt(item.Quantity) || 1;
    const totalItemPrice = price * quantity;

    html += `
      <div class="preview-item">
        <span class="qty">${quantity}×</span>
        <span style="flex: 1;">${product.Title || 'منتج'}</span>
        <span style="font-weight: 600;">${formatPrice(totalItemPrice)} EGP</span>
      </div>
    `;
  });

  container.innerHTML = html;

  // Update summary totals
  if (checkout.orderSubtotal) {
    checkout.orderSubtotal.textContent = formatPrice(checkout.subtotal) + ' EGP';
  }
  if (checkout.orderShipping) {
    checkout.orderShipping.textContent = checkout.shipping === 0 ? 'مجاناً' : formatPrice(checkout.shipping) + ' EGP';
  }
  if (checkout.orderDiscount) {
    checkout.orderDiscount.textContent = checkout.discount > 0 ? `- ${formatPrice(checkout.discount)} EGP` : '0 EGP';
    checkout.orderDiscount.style.color = checkout.discount > 0 ? 'var(--success, #10B981)' : '';
  }
  if (checkout.orderTotal) {
    checkout.orderTotal.textContent = formatPrice(checkout.total) + ' EGP';
  }

  // Update place order button
  if (checkout.placeOrderBtn) {
    checkout.placeOrderBtn.innerHTML = `<i class="fas fa-check-circle"></i> تأكيد الطلب (${formatPrice(checkout.total)} EGP)`;
  }
}

// =============================================
//  ORDER SUBMISSION
// =============================================

/**
 * Handle order submission
 */
async function handlePlaceOrder(e) {
  if (e) e.preventDefault();

  // Validate form
  if (!validateForm()) {
    return;
  }

  // Check if user is authenticated
  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'login.html';
    return;
  }

  // Check if cart is empty
  if (checkout.cartItems.length === 0) {
    showError('سلة التسوق فارغة. أضف منتجات قبل إتمام الطلب.');
    return;
  }

  // Get form data
  const formData = getFormData();

  // Prepare order data for API
  const orderData = {
    buyerId: user.userId,
    customerName: `${formData.firstName} ${formData.lastName}`,
    phone: formData.phone,
    address: formData.address,
    city: formData.city,
    postalCode: formData.postalCode,
    notes: formData.notes,
    paymentMethod: checkout.selectedPayment,
    cartItems: checkout.cartItems.map(item => ({
      productId: item.ProductID,
      sellerId: item.product ? item.product.SellerID : '',
      quantity: parseInt(item.Quantity) || 1,
      price: parseFloat(item.Price) || parseFloat(item.product ? item.product.Price : 0) || 0,
    })),
    totalAmount: checkout.total,
    coupon: checkout.appliedCoupon,
  };

  // Show loading state
  const btn = checkout.placeOrderBtn;
  const originalText = btn.innerHTML;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري معالجة الطلب...';
  btn.disabled = true;

  try {
    const result = await createOrder(orderData);

    if (result.success) {
      // Clear cart data from localStorage
      localStorage.removeItem('vexora_checkout_cart');
      localStorage.removeItem('vexora_checkout_total');
      localStorage.removeItem('vexora_checkout_coupon');

      // Show success message
      showSuccess('تم إتمام الطلب بنجاح! رقم الطلب: ' + result.data.orderId);

      // Redirect to order confirmation or orders page
      setTimeout(() => {
        window.location.href = `order-details.html?id=${result.data.orderId}`;
      }, 2000);

    } else {
      btn.innerHTML = originalText;
      btn.disabled = false;
      showError(result.message || 'فشل إتمام الطلب. يرجى المحاولة مرة أخرى.');
    }
  } catch (error) {
    console.error('Error placing order:', error);
    btn.innerHTML = originalText;
    btn.disabled = false;
    showError('حدث خطأ في إتمام الطلب. يرجى المحاولة مرة أخرى.');
  }
}

// =============================================
//  FORM HELPERS
// =============================================

/**
 * Validate checkout form
 */
function validateForm() {
  const firstName = checkout.firstName ? checkout.firstName.value.trim() : '';
  const lastName = checkout.lastName ? checkout.lastName.value.trim() : '';
  const email = checkout.email ? checkout.email.value.trim() : '';
  const phone = checkout.phone ? checkout.phone.value.trim() : '';
  const address = checkout.address ? checkout.address.value.trim() : '';
  const city = checkout.city ? checkout.city.value.trim() : '';

  if (!firstName || !lastName) {
    showError('يرجى إدخال الاسم الكامل.');
    return false;
  }

  if (!email || !isValidEmail(email)) {
    showError('يرجى إدخال بريد إلكتروني صحيح.');
    return false;
  }

  if (!phone || phone.length < 10) {
    showError('يرجى إدخال رقم هاتف صحيح.');
    return false;
  }

  if (!address) {
    showError('يرجى إدخال العنوان.');
    return false;
  }

  if (!city) {
    showError('يرجى اختيار المحافظة.');
    return false;
  }

  return true;
}

/**
 * Get form data as object
 */
function getFormData() {
  return {
    firstName: checkout.firstName ? checkout.firstName.value.trim() : '',
    lastName: checkout.lastName ? checkout.lastName.value.trim() : '',
    email: checkout.email ? checkout.email.value.trim() : '',
    phone: checkout.phone ? checkout.phone.value.trim() : '',
    address: checkout.address ? checkout.address.value.trim() : '',
    city: checkout.city ? checkout.city.value.value : '',
    postalCode: checkout.postalCode ? checkout.postalCode.value.trim() : '',
    notes: checkout.notes ? checkout.notes.value.trim() : '',
  };
}

/**
 * Validate email format
 */
function isValidEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

// =============================================
//  PAYMENT METHOD SELECTION
// =============================================

/**
 * Select payment method
 */
function selectPaymentMethod(method) {
  checkout.selectedPayment = method;

  checkout.paymentMethods.forEach(el => {
    el.classList.remove('active');
    if (el.dataset.method === method) {
      el.classList.add('active');
    }
  });
}

// =============================================
//  UI HELPERS
// =============================================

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
  }, 4000);
}

/**
 * Format price with thousands separator
 */
function formatPrice(price) {
  if (isNaN(price)) return '0';
  return Math.round(price).toLocaleString('ar-EG');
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
  // Payment method selection
  checkout.paymentMethods.forEach(el => {
    el.addEventListener('click', function() {
      selectPaymentMethod(this.dataset.method);
    });
  });

  // Place order
  if (checkout.placeOrderBtn) {
    checkout.placeOrderBtn.addEventListener('click', handlePlaceOrder);
  }

  // Form submit
  if (checkout.checkoutForm) {
    checkout.checkoutForm.addEventListener('submit', handlePlaceOrder);
  }

  // Phone number formatting (optional)
  if (checkout.phone) {
    checkout.phone.addEventListener('input', function() {
      // Remove non-numeric characters
      this.value = this.value.replace(/[^0-9+]/g, '');
    });
  }
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize checkout page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCheckout);
} else {
  initCheckout();
}

// Expose public functions
window.VexoraCheckout = {
  initCheckout,
  loadCartData,
  renderOrderSummary,
  handlePlaceOrder,
  selectPaymentMethod,
  validateForm,
};