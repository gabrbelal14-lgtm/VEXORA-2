/**
 * VEXORA — Seller Edit Product Logic
 * Handles editing products including loading existing product data,
 * updating product information, and handling image uploads.
 */

// =============================================
//  DOM References
// =============================================
const editProduct = {
  // Form elements
  form: document.getElementById('editProductForm'),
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
  existingImages: document.getElementById('existingImages'),

  // Buttons
  submitBtn: document.getElementById('submitBtn'),
  resetBtn: document.getElementById('resetBtn'),
  deleteBtn: document.getElementById('deleteBtn'),

  // Loading states
  loadingSpinner: document.getElementById('loadingSpinner'),

  // Data
  sellerId: null,
  productId: null,
  productData: null,
  uploadedImages: [],
  existingImageIds: [],
  deletedImageIds: [],
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize edit product page
 */
async function initEditProduct() {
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

    // Get product ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');

    if (!productId) {
      showError('معرف المنتج غير موجود.');
      return;
    }

    editProduct.productId = productId;

    // Show loading
    showLoading(true);

    // Get seller ID
    const sellerResult = await getSellerStoreByUser(user.userId);
    if (!sellerResult.success || !sellerResult.data) {
      showError('لم يتم العثور على متجر لهذا البائع.');
      return;
    }

    editProduct.sellerId = sellerResult.data.SellerID;

    // Load product data and categories in parallel
    await Promise.all([
      loadProductData(),
      loadCategories(),
    ]);

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing edit product:', error);
    showError('حدث خطأ في تحميل الصفحة. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load product data
 */
async function loadProductData() {
  try {
    const result = await getProductDetails(editProduct.productId);

    if (!result.success || !result.data) {
      showError(result.message || 'المنتج غير موجود.');
      return;
    }

    // Verify product belongs to this seller
    if (result.data.SellerID !== editProduct.sellerId) {
      showError('ليس لديك صلاحية لتعديل هذا المنتج.');
      return;
    }

    editProduct.productData = result.data;
    fillForm(result.data);

  } catch (error) {
    console.error('Error loading product:', error);
    throw error;
  }
}

/**
 * Load categories for dropdown
 */
async function loadCategories() {
  try {
    const result = await getCategories();

    if (result.success && result.data) {
      const select = editProduct.category;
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
        if (editProduct.productData && category.CategoryID === editProduct.productData.CategoryID) {
          option.selected = true;
        }
        select.appendChild(option);
      });
    }
  } catch (error) {
    console.warn('Error loading categories:', error);
  }
}

// =============================================
//  FORM FUNCTIONS
// =============================================

/**
 * Fill form with product data
 */
function fillForm(product) {
  if (editProduct.productName) {
    editProduct.productName.value = product.Title || '';
  }

  if (editProduct.price) {
    editProduct.price.value = product.Price || 0;
  }

  if (editProduct.oldPrice) {
    editProduct.oldPrice.value = product.OldPrice || 0;
  }

  if (editProduct.stock) {
    editProduct.stock.value = product.Stock || 0;
  }

  if (editProduct.description) {
    editProduct.description.value = product.Description || '';
  }

  if (editProduct.sku) {
    editProduct.sku.value = product.SKU || product.ProductID || '';
  }

  if (editProduct.status) {
    const status = product.Status || 'ACTIVE';
    // Set status dropdown to match product status
    Array.from(editProduct.status.options).forEach(option => {
      if (option.value === status) {
        option.selected = true;
      }
    });
  }

  // Render existing images
  renderExistingImages(product.images || []);
}

/**
 * Render existing product images
 */
function renderExistingImages(images) {
  const container = editProduct.existingImages;
  if (!container) return;

  if (!images || images.length === 0) {
    container.innerHTML = `
      <div style="color: var(--text-secondary); font-size: 0.9rem; padding: 8px 0;">
        لا توجد صور لهذا المنتج.
      </div>
    `;
    return;
  }

  let html = '';
  images.forEach((img, index) => {
    editProduct.existingImageIds.push(img.ImageID || img.id || index);

    html += `
      <div class="existing-image" data-image-id="${img.ImageID || img.id || index}" style="
        position: relative;
        width: 80px;
        height: 80px;
        border-radius: 12px;
        overflow: hidden;
        border: 2px solid #e2e8f0;
        display: inline-block;
        margin: 4px;
      ">
        <img src="${img.ImageURL}" alt="${img.FileName || 'صورة المنتج'}" style="width: 100%; height: 100%; object-fit: cover;">
        <button type="button" class="remove-existing" data-image-id="${img.ImageID || img.id || index}" style="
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
      </div>
    `;
  });

  container.innerHTML = html;

  // Add remove functionality
  container.querySelectorAll('.remove-existing').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const imageId = this.dataset.imageId;
      removeExistingImage(imageId);
    });
  });
}

/**
 * Remove existing image
 */
function removeExistingImage(imageId) {
  if (!confirm('هل أنت متأكد من إزالة هذه الصورة؟')) {
    return;
  }

  // Add to deleted images list
  editProduct.deletedImageIds.push(imageId);

  // Remove from DOM
  const container = editProduct.existingImages;
  const imgElement = container.querySelector(`.existing-image[data-image-id="${imageId}"]`);
  if (imgElement) {
    imgElement.remove();
  }

  // Remove from existing image IDs
  const index = editProduct.existingImageIds.indexOf(imageId);
  if (index !== -1) {
    editProduct.existingImageIds.splice(index, 1);
  }

  showSuccess('تم إزالة الصورة.');
}

// =============================================
//  IMAGE UPLOAD
// =============================================

/**
 * Handle image upload
 */
function handleImageUpload(e) {
  const files = e.target.files;
  if (!files || files.length === 0) return;

  const container = editProduct.imagePreview;
  if (!container) return;

  // Process each file
  for (const file of files) {
    if (!file.type.startsWith('image/')) continue;

    const reader = new FileReader();
    reader.onload = function(event) {
      const imgData = event.target.result;

      // Store image data
      editProduct.uploadedImages.push({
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
        display: inline-block;
        margin: 4px;
      `;

      previewDiv.innerHTML = `
        <img src="${imgData}" alt="${file.name}" style="width: 100%; height: 100%; object-fit: cover;">
        <button type="button" class="remove-new-image" style="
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
      previewDiv.querySelector('.remove-new-image').addEventListener('click', function(e) {
        e.stopPropagation();
        const index = Array.from(container.children).indexOf(previewDiv);
        editProduct.uploadedImages.splice(index, 1);
        previewDiv.remove();
        if (editProduct.imageUpload) {
          editProduct.imageUpload.value = '';
        }
      });
    };

    reader.readAsDataURL(file);
  }

  // Reset file input to allow re-upload of same file
  if (editProduct.imageUpload) {
    editProduct.imageUpload.value = '';
  }
}

/**
 * Setup drag and drop
 */
function setupDragAndDrop() {
  const area = editProduct.uploadArea;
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
      if (editProduct.imageUpload) {
        const dataTransfer = new DataTransfer();
        for (const file of files) {
          dataTransfer.items.add(file);
        }
        editProduct.imageUpload.files = dataTransfer.files;
        handleImageUpload({ target: editProduct.imageUpload });
      }
    }
  });

  area.addEventListener('click', function() {
    if (editProduct.imageUpload) {
      editProduct.imageUpload.click();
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
    productId: editProduct.productId,
    sellerId: editProduct.sellerId,
    categoryId: formData.category,
    title: formData.productName,
    description: formData.description,
    price: parseFloat(formData.price),
    oldPrice: parseFloat(formData.oldPrice) || 0,
    stock: parseInt(formData.stock) || 0,
    sku: formData.sku || '',
    status: formData.status || 'ACTIVE',
    images: editProduct.uploadedImages,
    deletedImages: editProduct.deletedImageIds,
  };

  // Show loading state
  const btn = editProduct.submitBtn;
  const originalText = btn ? btn.innerHTML : '';
  if (btn) {
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري التحديث...';
    btn.disabled = true;
  }

  try {
    const result = await updateProduct(productData);

    if (result.success) {
      showSuccess('تم تحديث المنتج بنجاح!');

      setTimeout(() => {
        window.location.href = 'products.html';
      }, 1500);
    } else {
      showError(result.message || 'فشل تحديث المنتج. يرجى المحاولة مرة أخرى.');
      if (btn) {
        btn.innerHTML = originalText;
        btn.disabled = false;
      }
    }
  } catch (error) {
    console.error('Error updating product:', error);
    showError('حدث خطأ في تحديث المنتج.');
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
  const name = editProduct.productName ? editProduct.productName.value.trim() : '';
  const category = editProduct.category ? editProduct.category.value : '';
  const price = editProduct.price ? editProduct.price.value.trim() : '';
  const stock = editProduct.stock ? editProduct.stock.value.trim() : '';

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
    productName: editProduct.productName ? editProduct.productName.value.trim() : '',
    category: editProduct.category ? editProduct.category.value : '',
    price: editProduct.price ? editProduct.price.value.trim() : '0',
    oldPrice: editProduct.oldPrice ? editProduct.oldPrice.value.trim() : '0',
    stock: editProduct.stock ? editProduct.stock.value.trim() : '0',
    description: editProduct.description ? editProduct.description.value.trim() : '',
    sku: editProduct.sku ? editProduct.sku.value.trim() : '',
    status: editProduct.status ? editProduct.status.value : 'ACTIVE',
  };
}

/**
 * Reset form
 */
function resetForm() {
  if (editProduct.form) {
    editProduct.form.reset();
  }

  // Clear new images
  editProduct.uploadedImages = [];
  if (editProduct.imagePreview) {
    editProduct.imagePreview.innerHTML = '';
  }
  if (editProduct.imageUpload) {
    editProduct.imageUpload.value = '';
  }

  // Reload product data to restore original state
  loadProductData();

  showSuccess('تم إعادة تعيين النموذج.');
}

/**
 * Handle delete product
 */
async function handleDelete() {
  if (!confirm('هل أنت متأكد من حذف هذا المنتج؟ لا يمكن التراجع عن هذا الإجراء.')) {
    return;
  }

  try {
    const result = await deleteProduct(editProduct.productId, editProduct.sellerId);

    if (result.success) {
      showSuccess('تم حذف المنتج بنجاح.');
      setTimeout(() => {
        window.location.href = 'products.html';
      }, 1500);
    } else {
      showError(result.message || 'فشل حذف المنتج.');
    }
  } catch (error) {
    console.error('Error deleting product:', error);
    showError('حدث خطأ في حذف المنتج.');
  }
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show loading state
 */
function showLoading(isLoading) {
  const spinner = editProduct.loadingSpinner;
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
  if (editProduct.form) {
    editProduct.form.addEventListener('submit', handleSubmit);
  }

  // Reset button
  if (editProduct.resetBtn) {
    editProduct.resetBtn.addEventListener('click', function(e) {
      e.preventDefault();
      resetForm();
    });
  }

  // Delete button
  if (editProduct.deleteBtn) {
    editProduct.deleteBtn.addEventListener('click', handleDelete);
  }

  // Image upload
  if (editProduct.imageUpload) {
    editProduct.imageUpload.addEventListener('change', handleImageUpload);
  }

  // Drag and drop
  setupDragAndDrop();

  // Sidebar navigation
  setupSidebarNavigation();

  // Price validation
  if (editProduct.price) {
    editProduct.price.addEventListener('input', function() {
      if (this.value < 0) this.value = 0;
    });
  }

  if (editProduct.stock) {
    editProduct.stock.addEventListener('input', function() {
      if (this.value < 0) this.value = 0;
    });
  }

  // Old price validation hint
  if (editProduct.oldPrice && editProduct.price) {
    editProduct.oldPrice.addEventListener('input', function() {
      const price = parseFloat(editProduct.price.value) || 0;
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

// When DOM is ready, initialize edit product page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initEditProduct);
} else {
  initEditProduct();
}

// Expose public functions
window.VexoraEditProduct = {
  initEditProduct,
  loadProductData,
  handleSubmit,
  resetForm,
  handleDelete,
  handleImageUpload,
  removeExistingImage,
};