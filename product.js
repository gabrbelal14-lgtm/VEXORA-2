/**
 * VEXORA — Product Details Page Logic
 * Handles product display, image gallery, reviews, related products, and interactions.
 */

// =============================================
//  DOM References
// =============================================
const productDetail = {
  // Product info
  productName: document.getElementById('productName'),
  productRating: document.getElementById('productRating'),
  reviewCount: document.getElementById('reviewCount'),
  currentPrice: document.getElementById('currentPrice'),
  oldPrice: document.getElementById('oldPrice'),
  saveBadge: document.getElementById('saveBadge'),
  sellerName: document.getElementById('sellerName'),
  sellerRating: document.getElementById('sellerRating'),
  sellerProducts: document.getElementById('sellerProducts'),
  productDescription: document.getElementById('productDescription'),
  productSpecs: document.getElementById('productSpecs'),

  // Gallery
  mainImage: document.getElementById('mainImage'),
  thumbnails: document.getElementById('thumbnails'),
  discountBadge: document.getElementById('discountBadge'),

  // Actions
  addToCartBtn: document.getElementById('addToCartBtn'),
  buyNowBtn: document.getElementById('buyNowBtn'),
  favoriteBtn: document.getElementById('favoriteBtn'),
  shareBtn: document.getElementById('shareBtn'),
  reportBtn: document.getElementById('reportBtn'),

  // Quantity
  quantityInput: document.getElementById('quantityInput'),
  quantityMinus: document.getElementById('quantityMinus'),
  quantityPlus: document.getElementById('quantityPlus'),

  // Reviews
  reviewsContainer: document.getElementById('reviewsContainer'),
  reviewForm: document.getElementById('reviewForm'),
  reviewRating: document.getElementById('reviewRating'),
  reviewComment: document.getElementById('reviewComment'),
  submitReviewBtn: document.getElementById('submitReviewBtn'),

  // Related products
  relatedProductsGrid: document.getElementById('relatedProductsGrid'),

  // Loading states
  loadingOverlay: document.getElementById('loadingOverlay'),

  // Product ID
  productId: null,

  // Current product data
  productData: null,
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize product details page
 */
async function initProductDetails() {
  try {
    // Get product ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');

    if (!productId) {
      showError('معرف المنتج غير موجود.');
      return;
    }

    productDetail.productId = productId;

    // Show loading
    showLoading(true);

    // Load product data
    await loadProductData(productId);

    // Setup event listeners
    setupEventListeners();

    // Load related products
    await loadRelatedProducts();

    // Update cart count
    updateCartCount();

  } catch (error) {
    console.error('Error initializing product details:', error);
    showError('حدث خطأ في تحميل تفاصيل المنتج.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load product data from API
 */
async function loadProductData(productId) {
  try {
    const result = await getProductDetails(productId);

    if (!result.success || !result.data) {
      showError(result.message || 'المنتج غير موجود.');
      return;
    }

    productDetail.productData = result.data;
    renderProduct(result.data);

  } catch (error) {
    console.error('Error loading product:', error);
    throw error;
  }
}

/**
 * Load related products from API
 */
async function loadRelatedProducts() {
  try {
    const product = productDetail.productData;
    if (!product) return;

    // Get products from same category
    const result = await getProducts(product.CategoryID || '', 1, 8);

    if (result.success && result.data) {
      // Filter out current product
      const related = result.data.filter(p => p.ProductID !== product.ProductID);
      renderRelatedProducts(related);
    }
  } catch (error) {
    console.warn('Error loading related products:', error);
  }
}

// =============================================
//  RENDER FUNCTIONS
// =============================================

/**
 * Render product details
 */
function renderProduct(product) {
  // Product name
  if (productDetail.productName) {
    productDetail.productName.textContent = product.Title || 'منتج بدون عنوان';
  }

  // Rating
  const rating = parseFloat(product.Rating) || 0;
  const reviewCount = product.reviews ? product.reviews.length : 0;

  if (productDetail.productRating) {
    productDetail.productRating.textContent = rating.toFixed(1);
  }
  if (productDetail.reviewCount) {
    productDetail.reviewCount.textContent = `(${reviewCount} تقييم)`;
  }

  // Price
  const price = parseFloat(product.Price) || 0;
  const oldPrice = parseFloat(product.OldPrice) || 0;

  if (productDetail.currentPrice) {
    productDetail.currentPrice.textContent = formatPrice(price) + ' EGP';
  }

  if (productDetail.oldPrice) {
    if (oldPrice > price) {
      productDetail.oldPrice.textContent = formatPrice(oldPrice) + ' EGP';
      productDetail.oldPrice.style.display = 'inline';
    } else {
      productDetail.oldPrice.style.display = 'none';
    }
  }

  // Save badge
  if (productDetail.saveBadge) {
    if (oldPrice > price) {
      const saved = oldPrice - price;
      productDetail.saveBadge.textContent = `وفر ${formatPrice(saved)} ج.م`;
      productDetail.saveBadge.style.display = 'inline-block';
    } else {
      productDetail.saveBadge.style.display = 'none';
    }
  }

  // Discount badge
  if (productDetail.discountBadge) {
    if (oldPrice > price) {
      const discount = Math.round(((oldPrice - price) / oldPrice) * 100);
      productDetail.discountBadge.textContent = `-${discount}%`;
      productDetail.discountBadge.style.display = 'inline-block';
    } else {
      productDetail.discountBadge.style.display = 'none';
    }
  }

  // Seller info
  if (productDetail.sellerName) {
    productDetail.sellerName.textContent = product.sellerName || 'VEXORA';
  }
  if (productDetail.sellerRating) {
    // Would need seller rating from API
    productDetail.sellerRating.textContent = '⭐ 4.9';
  }
  if (productDetail.sellerProducts) {
    // Would need seller product count from API
    productDetail.sellerProducts.textContent = '1.2K منتج';
  }

  // Description
  if (productDetail.productDescription) {
    productDetail.productDescription.textContent = product.Description || 'لا يوجد وصف لهذا المنتج.';
  }

  // Specifications (if any)
  if (productDetail.productSpecs && product.specifications) {
    let specsHtml = '';
    const specs = typeof product.specifications === 'string'
      ? JSON.parse(product.specifications)
      : product.specifications;

    if (specs && typeof specs === 'object') {
      Object.keys(specs).forEach(key => {
        specsHtml += `
          <li style="display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid rgba(0,0,0,0.04);">
            <span style="color: var(--text-secondary);">${key}</span>
            <span style="font-weight: 600;">${specs[key]}</span>
          </li>
        `;
      });
    }
    productDetail.productSpecs.innerHTML = specsHtml || '<li style="color: var(--text-secondary);">لا توجد مواصفات متاحة.</li>';
  }

  // Gallery
  renderGallery(product);

  // Reviews
  if (product.reviews && product.reviews.length > 0) {
    renderReviews(product.reviews);
  } else {
    renderNoReviews();
  }

  // Set initial quantity
  if (productDetail.quantityInput) {
    productDetail.quantityInput.value = 1;
  }
}

/**
 * Render product gallery
 */
function renderGallery(product) {
  const images = product.images || [];

  // Main image
  if (productDetail.mainImage) {
    const imageUrl = images.length > 0 ? images[0].ImageURL : '';
    productDetail.mainImage.src = imageUrl || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2280%22 height=%2280%22 viewBox=%220 0 80 80%22%3E%3Crect width=%2280%22 height=%2280%22 fill=%22%23f1f5f9%22/%3E%3Ctext x=%2240%22 y=%2245%22 text-anchor=%22middle%22 font-size=%2232%22 fill=%22%2394a3b8%22%3E📦%3C/text%3E%3C/svg%3E';
    productDetail.mainImage.alt = product.Title || 'صورة المنتج';
  }

  // Thumbnails
  if (productDetail.thumbnails) {
    if (images.length <= 1) {
      productDetail.thumbnails.style.display = 'none';
      return;
    }

    let html = '';
    images.forEach((img, index) => {
      html += `
        <div class="thumb ${index === 0 ? 'active' : ''}" data-index="${index}">
          <img src="${img.ImageURL}" alt="${product.Title}" 
               style="width: 100%; height: 100%; object-fit: cover; border-radius: var(--radius-sm);"
               onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2280%22 height=%2280%22 viewBox=%220 0 80 80%22%3E%3Crect width=%2280%22 height=%2280%22 fill=%22%23f1f5f9%22/%3E%3Ctext x=%2240%22 y=%2245%22 text-anchor=%22middle%22 font-size=%2232%22 fill=%22%2394a3b8%22%3E📦%3C/text%3E%3C/svg%3E'">
        </div>
      `;
    });

    productDetail.thumbnails.innerHTML = html;
    productDetail.thumbnails.style.display = 'flex';

    // Add click listeners to thumbnails
    productDetail.thumbnails.querySelectorAll('.thumb').forEach(thumb => {
      thumb.addEventListener('click', function() {
        const index = parseInt(this.dataset.index);
        const img = images[index];
        if (img && productDetail.mainImage) {
          productDetail.mainImage.src = img.ImageURL;
          // Update active state
          productDetail.thumbnails.querySelectorAll('.thumb').forEach(t => {
            t.classList.remove('active');
          });
          this.classList.add('active');
        }
      });
    });
  }
}

/**
 * Render reviews
 */
function renderReviews(reviews) {
  const container = productDetail.reviewsContainer;
  if (!container) return;

  let html = '';
  reviews.forEach(review => {
    const rating = parseFloat(review.Rating) || 0;
    const stars = getStarRating(rating);

    html += `
      <div class="review-item" style="padding: 16px 0; border-bottom: 1px solid rgba(0,0,0,0.04);">
        <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 4px;">
          <span style="font-weight: 700;">${review.BuyerName || 'مشتري'}</span>
          <span style="color: var(--warning);">${stars}</span>
          <span style="color: var(--text-secondary); font-size: 0.85rem;">${formatDate(review.CreatedAt)}</span>
        </div>
        <p style="color: var(--text-secondary);">${review.Comment || ''}</p>
      </div>
    `;
  });

  container.innerHTML = html;
}

/**
 * Render no reviews message
 */
function renderNoReviews() {
  const container = productDetail.reviewsContainer;
  if (!container) return;

  container.innerHTML = `
    <div style="text-align: center; padding: 30px 20px; color: var(--text-secondary);">
      <i class="fas fa-star" style="font-size: 2rem; opacity: 0.3; display: block; margin-bottom: 8px;"></i>
      <p>لا توجد مراجعات لهذا المنتج حتى الآن.</p>
      <p style="font-size: 0.9rem;">كن أول من يقيّم هذا المنتج!</p>
    </div>
  `;
}

/**
 * Render related products
 */
function renderRelatedProducts(products) {
  const container = productDetail.relatedProductsGrid;
  if (!container) return;

  if (!products || products.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; color: var(--text-secondary); padding: 20px;">
        لا توجد منتجات مشابهة.
      </div>
    `;
    return;
  }

  let html = '';
  products.forEach(product => {
    const price = parseFloat(product.Price) || 0;
    const oldPrice = parseFloat(product.OldPrice) || 0;

    html += `
      <div class="related-card" data-product-id="${product.ProductID}">
        <div class="r-img">
          <img src="${product.primaryImage || ''}" alt="${product.Title}" 
               style="width: 100%; height: 100%; object-fit: cover;"
               onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2280%22 height=%2280%22 viewBox=%220 0 80 80%22%3E%3Crect width=%2280%22 height=%2280%22 fill=%22%23f1f5f9%22/%3E%3Ctext x=%2240%22 y=%2245%22 text-anchor=%22middle%22 font-size=%2232%22 fill=%22%2394a3b8%22%3E📦%3C/text%3E%3C/svg%3E'">
        </div>
        <div class="r-info">
          <div class="r-name">${product.Title || 'منتج'}</div>
          <div>
            <span class="r-price">${formatPrice(price)} EGP</span>
            ${oldPrice > price ? `<span class="r-old">${formatPrice(oldPrice)} EGP</span>` : ''}
          </div>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;

  // Add click listeners
  container.querySelectorAll('.related-card').forEach(card => {
    card.addEventListener('click', function() {
      const productId = this.dataset.productId;
      if (productId) {
        window.location.href = `product-details.html?id=${productId}`;
      }
    });
  });
}

// =============================================
//  INTERACTION HANDLERS
// =============================================

/**
 * Handle add to cart
 */
async function handleAddToCart() {
  const user = getCurrentUser();

  if (!user) {
    if (confirm('يرجى تسجيل الدخول لإضافة المنتجات إلى السلة.')) {
      window.location.href = 'login.html';
    }
    return;
  }

  const productId = productDetail.productId;
  const quantity = parseInt(productDetail.quantityInput ? productDetail.quantityInput.value : 1);

  if (!productId) {
    showError('معرف المنتج غير موجود.');
    return;
  }

  const btn = productDetail.addToCartBtn;
  const originalText = btn.innerHTML;

  try {
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري...';
    btn.disabled = true;

    const result = await addToCart(user.userId, productId, quantity);

    if (result.success) {
      btn.innerHTML = '<i class="fas fa-check"></i> تمت الإضافة';
      btn.style.background = 'var(--success, #10B981)';
      updateCartCount();
      showSuccess('تم إضافة المنتج إلى السلة بنجاح!');
    } else {
      btn.innerHTML = originalText;
      btn.style.background = 'var(--error, #EF4444)';
      setTimeout(() => {
        btn.style.background = '';
      }, 2000);
      showError(result.message || 'فشل إضافة المنتج إلى السلة.');
    }
  } catch (error) {
    console.error('Add to cart error:', error);
    btn.innerHTML = originalText;
    showError('حدث خطأ في إضافة المنتج إلى السلة.');
  } finally {
    setTimeout(() => {
      btn.innerHTML = originalText;
      btn.disabled = false;
      btn.style.background = '';
    }, 1500);
  }
}

/**
 * Handle buy now
 */
function handleBuyNow() {
  const user = getCurrentUser();

  if (!user) {
    if (confirm('يرجى تسجيل الدخول لإتمام عملية الشراء.')) {
      window.location.href = 'login.html';
    }
    return;
  }

  // Add to cart first, then redirect to checkout
  handleAddToCart();
  // Redirect after a short delay
  setTimeout(() => {
    window.location.href = 'checkout.html';
  }, 1000);
}

/**
 * Handle toggle favorite
 */
async function handleToggleFavorite() {
  const user = getCurrentUser();

  if (!user) {
    if (confirm('يرجى تسجيل الدخول لإضافة المنتجات إلى المفضلة.')) {
      window.location.href = 'login.html';
    }
    return;
  }

  const productId = productDetail.productId;
  const btn = productDetail.favoriteBtn;
  const icon = btn.querySelector('i');

  if (!productId) return;

  try {
    const result = await toggleFavorite(user.userId, productId);

    if (result.success) {
      if (result.isFavorite) {
        icon.classList.remove('far');
        icon.classList.add('fas');
        btn.classList.add('active');
        showSuccess('تم إضافة المنتج إلى المفضلة!');
      } else {
        icon.classList.remove('fas');
        icon.classList.add('far');
        btn.classList.remove('active');
        showSuccess('تم إزالة المنتج من المفضلة.');
      }
    }
  } catch (error) {
    console.error('Toggle favorite error:', error);
    showError('حدث خطأ في تحديث المفضلة.');
  }
}

/**
 * Handle quantity change
 */
function updateQuantity(change) {
  const input = productDetail.quantityInput;
  if (!input) return;

  let value = parseInt(input.value) || 1;
  value += change;

  if (value < 1) value = 1;
  if (value > 99) value = 99;

  input.value = value;
}

/**
 * Handle share product
 */
function handleShare() {
  const url = window.location.href;
  const title = productDetail.productData ? productDetail.productData.Title : 'VEXORA منتج';

  if (navigator.share) {
    navigator.share({
      title: title,
      url: url,
    }).catch(() => {});
  } else {
    // Fallback: copy to clipboard
    navigator.clipboard.writeText(url).then(() => {
      showSuccess('تم نسخ رابط المنتج!');
    }).catch(() => {
      showError('لا يمكن نسخ الرابط.');
    });
  }
}

/**
 * Handle submit review
 */
async function handleSubmitReview(e) {
  e.preventDefault();

  const user = getCurrentUser();

  if (!user) {
    if (confirm('يرجى تسجيل الدخول لإضافة مراجعة.')) {
      window.location.href = 'login.html';
    }
    return;
  }

  const productId = productDetail.productId;
  const rating = productDetail.reviewRating ? parseInt(productDetail.reviewRating.value) : 5;
  const comment = productDetail.reviewComment ? productDetail.reviewComment.value.trim() : '';

  if (!productId) return;
  if (!comment) {
    showError('يرجى كتابة تعليق للمراجعة.');
    return;
  }

  const btn = productDetail.submitReviewBtn;
  const originalText = btn.innerHTML;

  try {
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري...';
    btn.disabled = true;

    const result = await addReview({
      productId: productId,
      buyerId: user.userId,
      rating: rating,
      comment: comment,
    });

    if (result.success) {
      showSuccess('تم إضافة مراجعتك بنجاح!');
      // Reload product data to show new review
      await loadProductData(productId);
      // Reset form
      if (productDetail.reviewForm) {
        productDetail.reviewForm.reset();
      }
    } else {
      showError(result.message || 'فشل إضافة المراجعة.');
    }
  } catch (error) {
    console.error('Submit review error:', error);
    showError('حدث خطأ في إضافة المراجعة.');
  } finally {
    btn.innerHTML = originalText;
    btn.disabled = false;
  }
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show/hide loading state
 */
function showLoading(isLoading) {
  const overlay = productDetail.loadingOverlay;
  if (overlay) {
    overlay.style.display = isLoading ? 'flex' : 'none';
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
  // Add to cart
  if (productDetail.addToCartBtn) {
    productDetail.addToCartBtn.addEventListener('click', handleAddToCart);
  }

  // Buy now
  if (productDetail.buyNowBtn) {
    productDetail.buyNowBtn.addEventListener('click', handleBuyNow);
  }

  // Favorite
  if (productDetail.favoriteBtn) {
    productDetail.favoriteBtn.addEventListener('click', handleToggleFavorite);
  }

  // Share
  if (productDetail.shareBtn) {
    productDetail.shareBtn.addEventListener('click', handleShare);
  }

  // Quantity controls
  if (productDetail.quantityMinus) {
    productDetail.quantityMinus.addEventListener('click', () => updateQuantity(-1));
  }
  if (productDetail.quantityPlus) {
    productDetail.quantityPlus.addEventListener('click', () => updateQuantity(1));
  }
  if (productDetail.quantityInput) {
    productDetail.quantityInput.addEventListener('change', function() {
      let value = parseInt(this.value) || 1;
      if (value < 1) value = 1;
      if (value > 99) value = 99;
      this.value = value;
    });
  }

  // Submit review
  if (productDetail.reviewForm) {
    productDetail.reviewForm.addEventListener('submit', handleSubmitReview);
  }

  // Report button (placeholder)
  if (productDetail.reportBtn) {
    productDetail.reportBtn.addEventListener('click', function() {
      showError('سيتم إرسال البلاغ إلى فريق الدعم.');
    });
  }

  // Listen for cart updates from other tabs/windows
  window.addEventListener('storage', function(e) {
    if (e.key === 'vexora_session') {
      updateCartCount();
    }
  });
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize product details page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initProductDetails);
} else {
  initProductDetails();
}

// Expose public functions
window.VexoraProductDetails = {
  initProductDetails,
  loadProductData,
  loadRelatedProducts,
  handleAddToCart,
  handleToggleFavorite,
  handleSubmitReview,
  updateCartCount,
};