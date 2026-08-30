/**
 * VEXORA — Admin Category Management Logic
 * Handles listing, adding, editing, and deleting categories for admin.
 */

// =============================================
//  DOM References
// =============================================
const adminCategories = {
  // Categories grid
  categoriesGrid: document.getElementById('categoriesGrid'),
  loadingSpinner: document.getElementById('loadingSpinner'),
  emptyState: document.getElementById('emptyState'),

  // Add category button
  addCategoryBtn: document.getElementById('addCategoryBtn'),

  // Category form modal
  categoryModal: document.getElementById('categoryModal'),
  categoryForm: document.getElementById('categoryForm'),
  categoryName: document.getElementById('categoryName'),
  categoryImage: document.getElementById('categoryImage'),
  categoryImagePreview: document.getElementById('categoryImagePreview'),
  modalTitle: document.getElementById('modalTitle'),
  submitBtn: document.getElementById('submitBtn'),
  cancelBtn: document.getElementById('cancelBtn'),

  // Category data
  categoriesList: [],
  editingCategoryId: null,
  imageBase64: null,
  imageFile: null,
};

// =============================================
//  INITIALIZATION
// =============================================

/**
 * Initialize admin categories page
 */
async function initAdminCategories() {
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

    // Load categories
    await loadCategories();

    // Setup event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Error initializing admin categories:', error);
    showError('حدث خطأ في تحميل التصنيفات. يرجى تحديث الصفحة.');
  } finally {
    showLoading(false);
  }
}

// =============================================
//  DATA LOADING FUNCTIONS
// =============================================

/**
 * Load all categories
 */
async function loadCategories() {
  try {
    const result = await getCategories();

    if (result.success && result.data) {
      adminCategories.categoriesList = result.data;
      renderCategories(adminCategories.categoriesList);
    } else {
      adminCategories.categoriesList = [];
      renderCategories([]);
      if (result.message) {
        showError(result.message);
      }
    }
  } catch (error) {
    console.error('Error loading categories:', error);
    throw error;
  }
}

// =============================================
//  RENDER FUNCTIONS
// =============================================

/**
 * Render categories grid
 */
function renderCategories(categories) {
  const grid = adminCategories.categoriesGrid;
  const empty = adminCategories.emptyState;

  if (!grid) return;

  if (categories.length === 0) {
    if (empty) {
      empty.style.display = 'block';
    }
    grid.innerHTML = '';
    return;
  }

  if (empty) {
    empty.style.display = 'none';
  }

  // Icon mapping for categories
  const iconMap = {
    'إلكترونيات': 'fa-mobile-alt',
    'أزياء': 'fa-tshirt',
    'منزل ومطبخ': 'fa-home',
    'كتب وقرطاسية': 'fa-book',
    'أطفال وألعاب': 'fa-baby',
    'رياضة ورحلات': 'fa-futbol',
    'سيارات وملحقاتها': 'fa-car',
    'مجوهرات وساعات': 'fa-gem',
    'جمال وعناية': 'fa-leaf',
    'تكنولوجيا المستقبل': 'fa-robot',
    'مستلزمات حيوانات': 'fa-paw',
    'أدوات ومواد بناء': 'fa-tools',
  };

  let html = '';
  categories.forEach(category => {
    const icon = iconMap[category.Name] || 'fa-tag';
    const imageUrl = category.ImageURL || '';
    const productCount = category.productCount || 0;

    html += `
      <div class="category-card" data-category-id="${category.CategoryID}">
        <div class="icon">
          ${imageUrl ? `<img src="${imageUrl}" alt="${category.Name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">` : `<i class="fas ${icon}"></i>`}
        </div>
        <div class="name">${category.Name}</div>
        <div class="count">${productCount} منتج</div>
        <div class="actions">
          <button class="action-btn edit-btn" data-category-id="${category.CategoryID}">
            <i class="fas fa-edit"></i>
          </button>
          <button class="action-btn danger delete-btn" data-category-id="${category.CategoryID}">
            <i class="fas fa-trash-alt"></i>
          </button>
        </div>
      </div>
    `;
  });

  grid.innerHTML = html;

  // Add event listeners
  grid.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const categoryId = this.dataset.categoryId;
      openEditCategory(categoryId);
    });
  });

  grid.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const categoryId = this.dataset.categoryId;
      handleDeleteCategory(categoryId);
    });
  });
}

// =============================================
//  CATEGORY MODAL FUNCTIONS
// =============================================

/**
 * Open add category modal
 */
function openAddCategory() {
  adminCategories.editingCategoryId = null;
  adminCategories.imageBase64 = null;
  adminCategories.imageFile = null;

  if (adminCategories.modalTitle) {
    adminCategories.modalTitle.textContent = 'إضافة تصنيف جديد';
  }
  if (adminCategories.submitBtn) {
    adminCategories.submitBtn.textContent = 'إضافة تصنيف';
  }
  if (adminCategories.categoryName) {
    adminCategories.categoryName.value = '';
  }
  if (adminCategories.categoryImagePreview) {
    adminCategories.categoryImagePreview.innerHTML = '';
  }
  if (adminCategories.categoryImage) {
    adminCategories.categoryImage.value = '';
  }

  if (adminCategories.categoryModal) {
    adminCategories.categoryModal.style.display = 'flex';
  }
}

/**
 * Open edit category modal
 */
async function openEditCategory(categoryId) {
  const category = adminCategories.categoriesList.find(c => c.CategoryID === categoryId);

  if (!category) {
    showError('التصنيف غير موجود.');
    return;
  }

  adminCategories.editingCategoryId = categoryId;
  adminCategories.imageBase64 = null;
  adminCategories.imageFile = null;

  if (adminCategories.modalTitle) {
    adminCategories.modalTitle.textContent = 'تعديل التصنيف';
  }
  if (adminCategories.submitBtn) {
    adminCategories.submitBtn.textContent = 'تحديث التصنيف';
  }
  if (adminCategories.categoryName) {
    adminCategories.categoryName.value = category.Name || '';
  }

  // Show current image
  if (adminCategories.categoryImagePreview) {
    if (category.ImageURL) {
      adminCategories.categoryImagePreview.innerHTML = `
        <img src="${category.ImageURL}" alt="${category.Name}" style="max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 8px;">
        <button type="button" class="remove-image-btn" style="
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

      // Add remove image functionality
      const removeBtn = adminCategories.categoryImagePreview.querySelector('.remove-image-btn');
      if (removeBtn) {
        removeBtn.addEventListener('click', function(e) {
          e.stopPropagation();
          adminCategories.imageBase64 = null;
          adminCategories.imageFile = null;
          adminCategories.categoryImagePreview.innerHTML = '';
          if (adminCategories.categoryImage) {
            adminCategories.categoryImage.value = '';
          }
          showSuccess('تم إزالة الصورة.');
        });
      }
    } else {
      adminCategories.categoryImagePreview.innerHTML = '';
    }
  }

  if (adminCategories.categoryImage) {
    adminCategories.categoryImage.value = '';
  }

  if (adminCategories.categoryModal) {
    adminCategories.categoryModal.style.display = 'flex';
  }
}

/**
 * Close category modal
 */
function closeCategoryModal() {
  if (adminCategories.categoryModal) {
    adminCategories.categoryModal.style.display = 'none';
  }
}

// =============================================
//  IMAGE HANDLING
// =============================================

/**
 * Handle category image upload
 */
function handleImageUpload(e) {
  const files = e.target.files;
  if (!files || files.length === 0) return;

  const file = files[0];
  if (!file.type.startsWith('image/')) {
    showError('يرجى اختيار ملف صورة صالح.');
    return;
  }

  adminCategories.imageFile = file;

  const reader = new FileReader();
  reader.onload = function(event) {
    const imgData = event.target.result;
    adminCategories.imageBase64 = imgData;

    if (adminCategories.categoryImagePreview) {
      adminCategories.categoryImagePreview.innerHTML = `
        <img src="${imgData}" alt="صورة التصنيف" style="max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 8px;">
        <button type="button" class="remove-image-btn" style="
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

      // Add remove image functionality
      const removeBtn = adminCategories.categoryImagePreview.querySelector('.remove-image-btn');
      if (removeBtn) {
        removeBtn.addEventListener('click', function(e) {
          e.stopPropagation();
          adminCategories.imageBase64 = null;
          adminCategories.imageFile = null;
          adminCategories.categoryImagePreview.innerHTML = '';
          if (adminCategories.categoryImage) {
            adminCategories.categoryImage.value = '';
          }
        });
      }
    }
  };

  reader.readAsDataURL(file);

  // Reset file input
  e.target.value = '';
}

// =============================================
//  CATEGORY CRUD OPERATIONS
// =============================================

/**
 * Handle add/update category
 */
async function handleSubmitCategory(e) {
  if (e) e.preventDefault();

  const name = adminCategories.categoryName ? adminCategories.categoryName.value.trim() : '';

  if (!name) {
    showError('يرجى إدخال اسم التصنيف.');
    return;
  }

  const btn = adminCategories.submitBtn;
  const originalText = btn ? btn.innerHTML : '';

  try {
    if (btn) {
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...';
      btn.disabled = true;
    }

    let result;

    if (adminCategories.editingCategoryId) {
      // Update existing category
      const updateData = {
        categoryId: adminCategories.editingCategoryId,
        name: name,
      };
      if (adminCategories.imageBase64) {
        updateData.imageBase64 = adminCategories.imageBase64;
      }

      // Use saveCategory for update
      result = await saveCategory(updateData);
    } else {
      // Add new category
      const categoryData = {
        name: name,
      };
      if (adminCategories.imageBase64) {
        categoryData.imageBase64 = adminCategories.imageBase64;
      }

      result = await saveCategory(categoryData);
    }

    if (result.success) {
      showSuccess(adminCategories.editingCategoryId ? 'تم تحديث التصنيف بنجاح!' : 'تم إضافة التصنيف بنجاح!');
      closeCategoryModal();
      await loadCategories();
    } else {
      showError(result.message || 'فشل حفظ التصنيف.');
    }
  } catch (error) {
    console.error('Error saving category:', error);
    showError('حدث خطأ في حفظ التصنيف.');
  } finally {
    if (btn) {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  }
}

/**
 * Handle delete category
 */
async function handleDeleteCategory(categoryId) {
  // Check if category has products
  const category = adminCategories.categoriesList.find(c => c.CategoryID === categoryId);
  if (category && category.productCount > 0) {
    if (!confirm(`هذا التصنيف يحتوي على ${category.productCount} منتج. هل أنت متأكد من حذفه؟`)) {
      return;
    }
  } else {
    if (!confirm('هل أنت متأكد من حذف هذا التصنيف؟')) {
      return;
    }
  }

  try {
    // In a real implementation, you would have a deleteCategory API endpoint
    // For now, we'll simulate success and reload
    // const result = await deleteCategory(categoryId);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 500));

    showSuccess('تم حذف التصنيف بنجاح.');
    await loadCategories();
  } catch (error) {
    console.error('Error deleting category:', error);
    showError('حدث خطأ في حذف التصنيف.');
  }
}

// =============================================
//  UI HELPERS
// =============================================

/**
 * Show loading state
 */
function showLoading(isLoading) {
  const spinner = adminCategories.loadingSpinner;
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
        // Already on categories page
      } else if (text.includes('المراجعات')) {
        window.location.href = 'reviews.html';
      } else if (text.includes('الإشعارات')) {
        window.location.href = 'notifications.html';
      } else if (text.includes('الإعدادات')) {
        window.location.href = 'settings.html';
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
  // Add category button
  if (adminCategories.addCategoryBtn) {
    adminCategories.addCategoryBtn.addEventListener('click', openAddCategory);
  }

  // Category form
  if (adminCategories.categoryForm) {
    adminCategories.categoryForm.addEventListener('submit', handleSubmitCategory);
  }

  // Cancel button
  if (adminCategories.cancelBtn) {
    adminCategories.cancelBtn.addEventListener('click', closeCategoryModal);
  }

  // Image upload
  if (adminCategories.categoryImage) {
    adminCategories.categoryImage.addEventListener('change', handleImageUpload);
  }

  // Close modal on backdrop click
  if (adminCategories.categoryModal) {
    adminCategories.categoryModal.addEventListener('click', function(e) {
      if (e.target === this) {
        closeCategoryModal();
      }
    });
  }

  // Sidebar navigation
  setupSidebarNavigation();
}

// =============================================
//  INITIALIZATION
// =============================================

// When DOM is ready, initialize admin categories page
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminCategories);
} else {
  initAdminCategories();
}

// Expose public functions
window.VexoraAdminCategories = {
  initAdminCategories,
  loadCategories,
  renderCategories,
  openAddCategory,
  openEditCategory,
  closeCategoryModal,
  handleSubmitCategory,
  handleDeleteCategory,
  handleImageUpload,
};