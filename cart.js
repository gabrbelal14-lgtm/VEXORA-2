/**
 * VEXORA — Cart Page Logic
 * Handles shopping cart functionality including:
 * - Loading cart items
 * - Updating quantities
 * - Removing items
 * - Applying coupons
 * - Checkout flow
 */

// =============================================
//  DOM References
// =============================================
const cart = {
  // Cart items container
  cartItemsContainer: document.getElementById('cartItemsContainer'),
  emptyCart: document.getElementById('emptyCart'),

  // Cart summary
  subtotal: document.getElementById('subtotal'),
  shipping: document.getElementById('shipping'),
  discount: document.getElementById('discount'),
  total: document.getElementById('total'),

  // Coupon
  couponInput: document.getElementById('couponInput'),
  applyCouponBtn: document.getElementById('applyCouponBtn'),
  couponMessage: document.getElementById('couponMessage'),

  // Checkout
  checkoutBtn: document.getElementById('checkoutBtn'),
  clearCartBtn: document.getElementById('clearCartBtn'),

  // Loading states
  loadingSpinner: document.getElementById('loadingSpinner'),

  // Cart data
  cartItems: [],
  appliedCoupon: null,
  shippingCost: 85, // Default shipping cost in EGP
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize cart page
 */
async function initCart() {
  try {
    // Check if user is authenticated
    const user = getCurrentUser();

    if (!user) {
      // Show empty state with login prompt
      showEmptyCart(true);
      return;
    }

    // Show loading
    showLoading(true);

    // Load cart items
    await loadCartItems();

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing cart:', error);
    showError('حدث خطأ في تحميل سلة التسوق. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load cart items from API
 */
async function loadCartItems() {
  try {
    const user = getCurrentUser();
    if (!user) {
      showEmptyCart(true);
      return;
    }

    const result = await getCart(user.userId);

    if (result.success && result.data) {
      cart.cartItems = result.data;

      if (cart.cartItems.length === 0) {
        showEmptyCart(false);
        return;
      }

      renderCartItems(cart.cartItems);
      updateCartSummary(cart.cartItems);

      // Hide empty cart, show items
      if (cart.emptyCart) cart.emptyCart.style.display = 'none';
      if (cart.cartItemsContainer) cart.cartItemsContainer.style.display = 'block';

    } else {
      showEmptyCart(false);
      showError(result.message || 'فشل تحميل السلة.');
    }
  } catch (error) {
    console.error('Error loading cart:', error);
    throw error;
  }
}

// =============================================
//  RENDER FUNCTIONS
// =============================================

/**
 * Render cart items
 */
function renderCartItems(items) {
  const container = cart.cartItemsContainer;
  if (!container) return;

  let html = '';

  // Cart header
  html += `
    <div class="cart-header">
      <h3><i class="fas fa-shopping-cart"></i> سلة التسوق (${items.length} منتج)</h3>
      <button class="clear-btn" id="clearCartBtn">
        <i class="fas fa-trash-alt"></i> تفريغ السلة
      </button>
    </div>
  `;

  // Cart items
  items.forEach((item, index) => {
    const product = item.product || {};
    const price = parseFloat(item.Price) || parseFloat(product.Price) || 0;
    const quantity = parseInt(item.Quantity) || 1;
    const totalItemPrice = price * quantity;
    const imageUrl = item.imageURL || product.primaryImage || '';

    html += `
      <div class="cart-item" data-cart-id="${item.CartID}" data-index="${index}">
        <div class="item-img">
          <img src="${imageUrl}" alt="${product.Title || 'منتج'}" 
               style="width: 100%; height: 100%; object-fit: cover; border-radius: var(--radius-sm);"
               onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2280%22 height=%2280%22 viewBox=%220 0 80 80%22%3E%3Crect width=%2280%22 height=%2280%22 fill=%22%23f1f5f9%22/%3E%3Ctext x=%2240%22 y=%2245%22 text-anchor=%22middle%22 font-size=%2232%22 fill=%22%2394a3b8%22%3E📦%3C/text%3E%3C/svg%3E'">
        </div>
        <div class="item-details">
          <div class="item-name">${product.Title || 'منتج'}</div>
          <div class="item-seller">بواسطة ${product.sellerName || 'VEXORA'}</div>
          <div class="item-price">${formatPrice(price)} EGP</div>
        </div>
        <div class="item-actions">
          <div class="qty-control">
            <button class="qty-minus" data-index="${index}">-</button>
            <span class="qty-value">${quantity}</span>
            <button class="qty-plus" data-index="${index}">+</button>
          </div>
          <button class="remove-btn" data-index="${index}">
            <i class="fas fa-trash-alt"></i>
          </button>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;

  // Add event listeners to cart items
  container.querySelectorAll('.qty-minus').forEach(btn => {
    btn.addEventListener('click', function() {
      const index = parseInt(this.dataset.index);
      updateQuantity(index, -1);
    });
  });

  container.querySelectorAll('.qty-plus').forEach(btn => {
    btn.addEventListener('click', function() {
      const index = parseInt(this.dataset.index);
      updateQuantity(index, 1);
    });
  });

  container.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const index = parseInt(this.dataset.index);
      removeCartItem(index);
    });
  });

  // Clear cart button (inside cart)
  const clearBtn = container.querySelector('#clearCartBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', clearCart);
  }
}

/**
 * Update cart summary
 */
function updateCartSummary(items) {
  let subtotal = 0;
  items.forEach(item => {
    const product = item.product || {};
    const price = parseFloat(item.Price) || parseFloat(product.Price) || 0;
    const quantity = parseInt(item.Quantity) || 1;
    subtotal += price * quantity;
  });

  // Calculate shipping (free for orders over 500 EGP)
  let shipping = subtotal > 500 ? 0 : cart.shippingCost;

  // Apply coupon discount if any
  let discountAmount = 0;
  if (cart.appliedCoupon) {
    discountAmount = subtotal * (cart.appliedCoupon.discount / 100);
    if (discountAmount > cart.appliedCoupon.maxDiscount) {
      discountAmount = cart.appliedCoupon.maxDiscount;
    }
  }

  const total = subtotal + shipping - discountAmount;

  // Update DOM
  if (cart.subtotal) {
    cart.subtotal.textContent = formatPrice(subtotal) + ' EGP';
  }
  if (cart.shipping) {
    cart.shipping.textContent = (shipping === 0) ? 'مجاناً' : `+ ${formatPrice(shipping)} EGP`;
  }
  if (cart.discount) {
    cart.discount.textContent = discountAmount > 0 ? `- ${formatPrice(discountAmount)} EGP` : '0 EGP';
    cart.discount.style.color = discountAmount > 0 ? 'var(--success, #10B981)' : '';
  }
  if (cart.total) {
    cart.total.textContent = formatPrice(total) + ' EGP';
  }

  // Update checkout button
  if (cart.checkoutBtn) {
    cart.checkoutBtn.innerHTML = `<i class="fas fa-arrow-left"></i> إتمام الشراء (${formatPrice(total)} EGP)`;
  }
}

/**
 * Show empty cart
 */
function showEmptyCart(isLoggedOut) {
  const empty = cart.emptyCart;
  const container = cart.cartItemsContainer;

  if (empty) {
    empty.style.display = 'block';
    if (isLoggedOut) {
      empty.innerHTML = `
        <i class="fas fa-sign-in-alt"></i>
        <h3>يرجى تسجيل الدخول</h3>
        <p>سجل الدخول لعرض منتجاتك في سلة التسوق.</p>
        <a href="login.html" class="btn btn-primary">تسجيل الدخول</a>
      `;
    } else {
      empty.innerHTML = `
        <i class="fas fa-shopping-bag"></i>
        <h3>سلة التسوق فارغة</h3>
        <p>لم تقم بإضافة أي منتجات إلى سلة التسوق بعد.</p>
        <a href="products.html" class="btn btn-primary">استكشاف المنتجات</a>
      `;
    }
  }

  if (container) {
    container.style.display = 'none';
  }

  // Reset summary
  if (cart.subtotal) cart.subtotal.textContent = '0 EGP';
  if (cart.shipping) cart.shipping.textContent = '0 EGP';
  if (cart.discount) cart.discount.textContent = '0 EGP';
  if (cart.total) cart.total.textContent = '0 EGP';

  // Disable checkout button
  if (cart.checkoutBtn) {
    cart.checkoutBtn.disabled = true;
    cart.checkoutBtn.innerHTML = '<i class="fas fa-arrow-left"></i> إتمام الشراء';
  }
}

// =============================================
//  INTERACTION HANDLERS
// =============================================

/**
 * Update item quantity
 */
async function updateQuantity(index, change) {
  const item = cart.cartItems[index];
  if (!item) return;

  const currentQty = parseInt(item.Quantity) || 1;
  const newQty = Math.max(1, currentQty + change);

  if (newQty === currentQty) return;

  const user = getCurrentUser();
  if (!user) return;

  try {
    // Update quantity in API
    const result = await updateCartQuantity(user.userId, item.ProductID, newQty);

    if (result.success) {
      // Update local data
      item.Quantity = newQty;
      cart.cartItems[index] = item;

      // Re-render cart
      renderCartItems(cart.cartItems);
      updateCartSummary(cart.cartItems);

      // Update cart badge
      updateCartCount();

    } else {
      showError(result.message || 'فشل تحديث الكمية.');
    }
  } catch (error) {
    console.error('Error updating quantity:', error);
    showError('حدث خطأ في تحديث الكمية.');
  }
}

/**
 * Remove item from cart
 */
async function removeCartItem(index) {
  const item = cart.cartItems[index];
  if (!item) return;

  if (!confirm('هل أنت متأكد من إزالة هذا المنتج من السلة؟')) {
    return;
  }

  const user = getCurrentUser();
  if (!user) return;

  try {
    const result = await removeFromCart(user.userId, item.ProductID);

    if (result.success) {
      // Remove from local data
      cart.cartItems.splice(index, 1);

      if (cart.cartItems.length === 0) {
        showEmptyCart(false);
      } else {
        // Re-render cart
        renderCartItems(cart.cartItems);
        updateCartSummary(cart.cartItems);
      }

      // Update cart badge
      updateCartCount();

      showSuccess('تم إزالة المنتج من السلة.');

    } else {
      showError(result.message || 'فشل إزالة المنتج.');
    }
  } catch (error) {
    console.error('Error removing item:', error);
    showError('حدث خطأ في إزالة المنتج.');
  }
}

/**
 * Clear entire cart
 */
async function clearCart() {
  if (!confirm('هل أنت متأكد من تفريغ سلة التسوق بالكامل؟')) {
    return;
  }

  const user = getCurrentUser();
  if (!user) return;

  try {
    // Remove all items one by one (or use syncCart with empty array)
    const result = await syncCart(user.userId, []);

    if (result.success) {
      cart.cartItems = [];
      showEmptyCart(false);
      updateCartCount();
      showSuccess('تم تفريغ سلة التسوق.');
    } else {
      showError(result.message || 'فشل تفريغ السلة.');
    }
  } catch (error) {
    console.error('Error clearing cart:', error);
    showError('حدث خطأ في تفريغ السلة.');
  }
}

/**
 * Apply coupon code
 */
async function applyCoupon() {
  const input = cart.couponInput;
  if (!input) return;

  const code = input.value.trim().toUpperCase();
  if (!code) {
    showError('يرجى إدخال رمز الخصم.');
    return;
  }

  try {
    // In a real implementation, you would call a coupon validation API
    // For now, we'll simulate with some predefined coupons
    const coupons = {
      'SAVE10': { discount: 10, maxDiscount: 100 },
      'SAVE20': { discount: 20, maxDiscount: 200 },
      'FREESHIP': { discount: 0, maxDiscount: 0, freeShipping: true },
    };

    const coupon = coupons[code];
    if (!coupon) {
      showError('رمز الخصم غير صالح.');
      if (cart.couponMessage) {
        cart.couponMessage.textContent = 'رمز الخصم غير صالح';
        cart.couponMessage.style.color = 'var(--error, #EF4444)';
      }
      return;
    }

    cart.appliedCoupon = { ...coupon, code };

    // If free shipping coupon
    if (coupon.freeShipping) {
      cart.shippingCost = 0;
    } else {
      cart.shippingCost = 85; // Reset shipping cost
    }

    // Update summary
    updateCartSummary(cart.cartItems);

    if (cart.couponMessage) {
      cart.couponMessage.textContent = `تم تطبيق الخصم ${coupon.discount}%!`;
      cart.couponMessage.style.color = 'var(--success, #10B981)';
    }

    showSuccess('تم تطبيق رمز الخصم بنجاح!');

  } catch (error) {
    console.error('Error applying coupon:', error);
    showError('حدث خطأ في تطبيق الخصم.');
  }
}

/**
 * Proceed to checkout
 */
function handleCheckout() {
  const user = getCurrentUser();

  if (!user) {
    window.location.href = 'login.html';
    return;
  }

  if (cart.cartItems.length === 0) {
    showError('سلة التسوق فارغة.');
    return;
  }

  // Save cart data to localStorage for checkout page
  try {
    localStorage.setItem('vexora_checkout_cart', JSON.stringify(cart.cartItems));
    localStorage.setItem('vexora_checkout_total', cart.total ? cart.total.textContent : '0');
  } catch (e) {
    console.warn('Could not save checkout data:', e);
  }

  window.location.href = 'checkout.html';
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show/hide loading state
 */
function showLoading(isLoading) {
  const spinner = cart.loadingSpinner;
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
 * Update cart count badge
 */
async function updateCartCount() {
  const user = getCurrentUser();
  if (!user) return;

  try {
    const result = await getCart(user.userId);
    if (result.success && result.data) {
      const count = result.data.reduce((total, item) => total + parseInt(item.Quantity || 0), 0);
      const badges = document.querySelectorAll('.cart-badge, .badge-cart');
      badges.forEach(badge => {
        if (count > 0) {
          badge.textContent = count;
          badge.style.display = 'inline-block';
        } else {
          badge.style.display = 'none';
        }
      });
    }
  } catch (error) {
    console.warn('Could not update cart count:', error);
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
//  EVENT LISTENERS SETUP
// =============================================

/**
 * Setup all event listeners
 */
function setupEventListeners() {
  // Apply coupon
  if (cart.applyCouponBtn) {
    cart.applyCouponBtn.addEventListener('click', applyCoupon);
  }
  if (cart.couponInput) {
    cart.couponInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyCoupon();
      }
    });
  }

  // Checkout
  if (cart.checkoutBtn) {
    cart.checkoutBtn.addEventListener('click', handleCheckout);
  }

  // Clear cart (outside cart)
  if (cart.clearCartBtn) {
    cart.clearCartBtn.addEventListener('click', clearCart);
  }

  // Listen for cart updates from other tabs/windows
  window.addEventListener('storage', function(e) {
    if (e.key === 'vexora_session') {
      updateCartCount();
      loadCartItems();
    }
  });
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize cart page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCart);
} else {
  initCart();
}

// Expose public functions
window.VexoraCart = {
  initCart,
  loadCartItems,
  updateQuantity,
  removeCartItem,
  clearCart,
  applyCoupon,
  handleCheckout,
  updateCartCount,
};