/**
 * VEXORA — Seller Add Product Logic
 * Handles adding new products including form validation, image upload, and product submission.
 */

// =============================================
//  DOM References
// =============================================
const addProduct = {
  // Form elements
  form: document.getElementById('addProductForm'),
  productName: document.getElementById('productName'),
  category: document.getElementById('category'),
  price: document.getElementById('price'),
  oldPrice: document.getElementById('oldPrice'),
  stock: document.getElementById('stock'),
  description: document.getElementById('description'),
  sku: document.getElementById('sku'),
  status: document.getElementById('status'),

  // Image upload
  imageUpload: document.getElementById('imageUpload'),
  imagePreview: document.getElementById('imagePreview'),
  uploadArea: document.getElementById('uploadArea'),

  // Buttons
  submitBtn: document.getElementById('submitBtn'),
  resetBtn: document.getElementById('resetBtn'),

  // Loading states
  loadingSpinner: document.getElementById('loadingSpinner'),

  // Data
  sellerId: null,
  uploadedImages: [],
  imageFiles: [],
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize add product page
 */
async function initAddProduct() {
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

    // Get seller ID
    const sellerResult = await getSellerStoreByUser(user.userId);
    if (!sellerResult.success || !sellerResult.data) {
      showError('لم يتم العثور على متجر لهذا البائع.');
      return;
    }

    addProduct.sellerId = sellerResult.data.SellerID;

    // Load categories
    await loadCategories();

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing add product:', error);
    showError('حدث خطأ في تحميل الصفحة. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load categories for dropdown
 */
async function loadCategories() {
  try {
    const result = await getCategories();

    if (result.success && result.data) {
      const select = addProduct.category;
      if (!select) return;

      // Clear existing options except first
      while (select.options.length > 1) {
        select.remove(1);
      }

      // Add categories
      result.data.forEach(category => {
        const option = document.createElement('option');
        option.value = category.CategoryID;
        option.textContent = category.Name;
        select.appendChild(option);
      });
    }
  } catch (error) {
    console.warn('Error loading categories:', error);
  }
}

// =============================================
//  IMAGE HANDLING
// =============================================

/**
 * Handle image upload
 */
function handleImageUpload(e) {
  const files = e.target.files;
  if (!files || files.length === 0) return;

  const container = addProduct.imagePreview;
  if (!container) return;

  // Clear previous images
  container.innerHTML = '';

  // Process each file
  for (const file of files) {
    if (!file.type.startsWith('image/')) continue;

    const reader = new FileReader();
    reader.onload = function(event) {
      const imgData = event.target.result;

      // Store image data
      addProduct.uploadedImages.push({
        base64Data: imgData,
        fileName: file.name,
        mimeType: file.type,
      });

      // Create preview
      const previewDiv = document.createElement('div');
      previewDiv.style.cssText = `
        position: relative;
        width: 80px;
        height: 80px;
        border-radius: 12px;
        overflow: hidden;
        border: 2px solid var(--primary);
      `;

      previewDiv.innerHTML = `
        <img src="${imgData}" alt="${file.name}" style="width: 100%; height: 100%; object-fit: cover;">
        <button type="button" class="remove-image" style="
          position: absolute;
          top: -6px;
          right: -6px;
          background: var(--error, #EF4444);
          color: white;
          border: none;
          border-radius: 50%;
          width: 24px;
          height: 24px;
          cursor: pointer;
          font-size: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        ">
          <i class="fas fa-times"></i>
        </button>
      `;

      container.appendChild(previewDiv);

      // Add remove functionality
      previewDiv.querySelector('.remove-image').addEventListener('click', function(e) {
        e.stopPropagation();
        const index = Array.from(container.children).indexOf(previewDiv);
        addProduct.uploadedImages.splice(index, 1);
        previewDiv.remove();
        if (addProduct.imageUpload) {
          addProduct.imageUpload.value = '';
        }
      });
    };

    reader.readAsDataURL(file);
  }

  // Reset file input to allow re-upload of same file
  if (addProduct.imageUpload) {
    addProduct.imageUpload.value = '';
  }
}

/**
 * Handle drag and drop
 */
function setupDragAndDrop() {
  const area = addProduct.uploadArea;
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
      if (addProduct.imageUpload) {
        // Create a new FileList-like object
        const dataTransfer = new DataTransfer();
        for (const file of files) {
          dataTransfer.items.add(file);
        }
        addProduct.imageUpload.files = dataTransfer.files;
        handleImageUpload({ target: addProduct.imageUpload });
      }
    }
  });

  // Click to upload
  area.addEventListener('click', function() {
    if (addProduct.imageUpload) {
      addProduct.imageUpload.click();
    }
  });
}

// =============================================
//  FORM SUBMISSION
// =============================================

/**
 * Handle form submission
 */
async function handleSubmit(e) {
  e.preventDefault();

  // Validate form
  if (!validateForm()) {
    return;
  }

  // Get form data
  const formData = getFormData();

  // Prepare product data for API
  const productData = {
    sellerId: addProduct.sellerId,
    categoryId: formData.category,
    title: formData.productName,
    description: formData.description,
    price: parseFloat(formData.price),
    oldPrice: parseFloat(formData.oldPrice) || 0,
    stock: parseInt(formData.stock) || 0,
    sku: formData.sku || '',
    status: formData.status || 'ACTIVE',
    images: addProduct.uploadedImages,
  };

  // Show loading state
  const btn = addProduct.submitBtn;
  const originalText = btn ? btn.innerHTML : '';
  if (btn) {
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...';
    btn.disabled = true;
  }

  try {
    const result = await addProduct(productData);

    if (result.success) {
      showSuccess('تم إضافة المنتج بنجاح!');

      // Redirect to products list after a delay
      setTimeout(() => {
        window.location.href = 'products.html';
      }, 1500);
    } else {
      showError(result.message || 'فشل إضافة المنتج. يرجى المحاولة مرة أخرى.');
      if (btn) {
        btn.innerHTML = originalText;
        btn.disabled = false;
      }
    }
  } catch (error) {
    console.error('Error adding product:', error);
    showError('حدث خطأ في إضافة المنتج.');
    if (btn) {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  }
}

/**
 * Validate form
 */
function validateForm() {
  const name = addProduct.productName ? addProduct.productName.value.trim() : '';
  const category = addProduct.category ? addProduct.category.value : '';
  const price = addProduct.price ? addProduct.price.value.trim() : '';
  const stock = addProduct.stock ? addProduct.stock.value.trim() : '';

  if (!name) {
    showError('يرجى إدخال اسم المنتج.');
    return false;
  }

  if (!category) {
    showError('يرجى اختيار التصنيف.');
    return false;
  }

  if (!price || isNaN(parseFloat(price)) || parseFloat(price) <= 0) {
    showError('يرجى إدخال سعر صحيح للمنتج.');
    return false;
  }

  if (!stock || isNaN(parseInt(stock)) || parseInt(stock) < 0) {
    showError('يرجى إدخال كمية صحيحة.');
    return false;
  }

  return true;
}

/**
 * Get form data
 */
function getFormData() {
  return {
    productName: addProduct.productName ? addProduct.productName.value.trim() : '',
    category: addProduct.category ? addProduct.category.value : '',
    price: addProduct.price ? addProduct.price.value.trim() : '0',
    oldPrice: addProduct.oldPrice ? addProduct.oldPrice.value.trim() : '0',
    stock: addProduct.stock ? addProduct.stock.value.trim() : '0',
    description: addProduct.description ? addProduct.description.value.trim() : '',
    sku: addProduct.sku ? addProduct.sku.value.trim() : '',
    status: addProduct.status ? addProduct.status.value : 'ACTIVE',
  };
}

/**
 * Reset form
 */
function resetForm() {
  if (addProduct.form) {
    addProduct.form.reset();
  }

  // Clear images
  addProduct.uploadedImages = [];
  if (addProduct.imagePreview) {
    addProduct.imagePreview.innerHTML = '';
  }
  if (addProduct.imageUpload) {
    addProduct.imageUpload.value = '';
  }

  showSuccess('تم إعادة تعيين النموذج.');
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show loading state
 */
function showLoading(isLoading) {
  const spinner = addProduct.loadingSpinner;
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
      } else if (text.includes('إضافة منتج')) {
        // Already on add product page
      } else if (text.includes('الطلبات')) {
        window.location.href = 'orders.html';
      } else if (text.includes('العملاء')) {
        window.location.href = 'customers.html';
      } else if (text.includes('إعدادات المتجر')) {
        window.location.href = 'store-settings.html';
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
  // Form submission
  if (addProduct.form) {
    addProduct.form.addEventListener('submit', handleSubmit);
  }

  // Reset button
  if (addProduct.resetBtn) {
    addProduct.resetBtn.addEventListener('click', function(e) {
      e.preventDefault();
      resetForm();
    });
  }

  // Image upload
  if (addProduct.imageUpload) {
    addProduct.imageUpload.addEventListener('change', handleImageUpload);
  }

  // Drag and drop
  setupDragAndDrop();

  // Sidebar navigation
  setupSidebarNavigation();

  // Price validation (prevent negative values)
  if (addProduct.price) {
    addProduct.price.addEventListener('input', function() {
      if (this.value < 0) this.value = 0;
    });
  }

  if (addProduct.stock) {
    addProduct.stock.addEventListener('input', function() {
      if (this.value < 0) this.value = 0;
    });
  }

  // Old price should be greater than price (validation hint)
  if (addProduct.oldPrice && addProduct.price) {
    addProduct.oldPrice.addEventListener('input', function() {
      const price = parseFloat(addProduct.price.value) || 0;
      const oldPrice = parseFloat(this.value) || 0;
      if (oldPrice > 0 && oldPrice <= price) {
        this.style.borderColor = 'var(--warning, #F59E0B)';
      } else {
        this.style.borderColor = '';
      }
    });
  }
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize add product page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAddProduct);
} else {
  initAddProduct();
}

// Expose public functions
window.VexoraAddProduct = {
  initAddProduct,
  handleSubmit,
  resetForm,
  handleImageUpload,
};