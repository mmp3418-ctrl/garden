import type { Language } from '../types'

export interface AdminDictionary {
  brand: string
  loginTitle: string
  loginSubtitle: string
  username: string
  password: string
  showPassword: string
  hidePassword: string
  signIn: string
  signingIn: string
  logout: string
  invalidCredentials: string
  dashboard: string
  tabs: {
    home: string
    about: string
    accommodation: string
    facilities: string
    services: string
    dining: string
    gallery: string
    contact: string
  }
  stats: {
    facilities: string
    services: string
    gallery: string
    unread: string
    updated: string
  }
  save: string
  saveAll: string
  saving: string
  saved: string
  error: string
  loading: string
  upload: string
  uploading: string
  remove: string
  add: string
  edit: string
  delete: string
  cancel: string
  confirmDelete: string
  reorderUp: string
  reorderDown: string
  markRead: string
  markUnread: string
  noMessages: string
  noGallery: string
  noFacilities: string
  noServices: string
  noAccommodations: string
  noDining: string
  bannerPreview: string
  bannerImage: string
  aboutImage: string
  bilingualHint: string
  dropHint: string
  filterAll: string
  filterUnread: string
  securityTitle: string
  securityHint: string
  newUsername: string
  newPassword: string
  confirmPassword: string
  updateCredentials: string
  credentialsUpdated: string
  passwordMismatch: string
  unsaved: string
  restoreDefault: string
  restored: string
  seedFacilities: string
  seeded: string
  searchMessages: string
  selected: string
  bulkDelete: string
  sectionBanner: string
  sectionOverview: string
  chars: string
  websiteLogo: string
  logoHint: string
  removeLogo: string
  logoUploading: string
  iconPicker: string
  contactsSection: string
  inboxSection: string
  active: string
  inactive: string
}

const ar: AdminDictionary = {
  brand: 'Garden City LLC.',
  loginTitle: 'دخول لوحة التحكم',
  loginSubtitle: 'إدارة محتوى الموقع والوسائط',
  username: 'اسم المستخدم',
  password: 'كلمة المرور',
  showPassword: 'إظهار',
  hidePassword: 'إخفاء',
  signIn: 'تسجيل الدخول',
  signingIn: 'جارٍ الدخول...',
  logout: 'تسجيل الخروج',
  invalidCredentials: 'اسم المستخدم أو كلمة المرور غير صحيحة',
  dashboard: 'لوحة التحكم',
  tabs: {
    home: 'الرئيسية والهوية',
    about: 'من نحن',
    accommodation: 'الإقامة',
    facilities: 'المرافق والخدمات المساندة',
    services: 'خدماتنا',
    dining: 'المطاعم والضيافة',
    gallery: 'معرض الصور',
    contact: 'التواصل والرسائل الواردة',
  },
  stats: {
    facilities: 'المرافق',
    services: 'الخدمات',
    gallery: 'صور المعرض',
    unread: 'غير مقروء',
    updated: 'آخر تحديث',
  },
  save: 'حفظ',
  saveAll: 'حفظ التغييرات',
  saving: 'جارٍ الحفظ...',
  saved: 'تم الحفظ بنجاح',
  error: 'حدث خطأ، حاول مرة أخرى',
  loading: 'جارٍ التحميل...',
  upload: 'رفع صورة',
  uploading: 'جارٍ الرفع...',
  remove: 'إزالة',
  add: 'إضافة',
  edit: 'تعديل',
  delete: 'حذف',
  cancel: 'إلغاء',
  confirmDelete: 'هل أنت متأكد من الحذف؟',
  reorderUp: 'أعلى',
  reorderDown: 'أسفل',
  markRead: 'تعيين كمقروء',
  markUnread: 'تعيين كغير مقروء',
  noMessages: 'لا توجد رسائل حالياً',
  noGallery: 'لا توجد صور في المعرض',
  noFacilities: 'لا توجد مرافق بعد — أضف مرفقاً أو عبّئ الافتراضيات',
  noServices: 'لا توجد خدمات بعد — أضف خدمة جديدة',
  noAccommodations: 'لا توجد وحدات إقامة بعد — أضف وحدة جديدة',
  noDining: 'لا توجد مطاعم بعد — أضف مطعماً أو مقهى',
  bannerPreview: 'معاينة الواجهة الرئيسية',
  bannerImage: 'صورة الواجهة الرئيسية',
  aboutImage: 'صورة صفحة من نحن',
  bilingualHint: 'عربي / English',
  dropHint: 'اسحب الصور وأفلتها هنا، أو اختر صوراً للرفع',
  filterAll: 'الكل',
  filterUnread: 'غير مقروء',
  securityTitle: 'تغيير بيانات الدخول',
  securityHint: 'تحديث اسم المستخدم وكلمة المرور للوحة التحكم',
  newUsername: 'اسم المستخدم الجديد',
  newPassword: 'كلمة المرور الجديدة',
  confirmPassword: 'تأكيد كلمة المرور',
  updateCredentials: 'تحديث بيانات الدخول',
  credentialsUpdated: 'تم تحديث بيانات الدخول بنجاح',
  passwordMismatch: 'كلمتا المرور غير متطابقتين',
  unsaved: 'تغييرات غير محفوظة',
  restoreDefault: 'استعادة النص الافتراضي',
  restored: 'تمت استعادة النص الافتراضي',
  seedFacilities: 'تعبئة كتالوج المرافق',
  seeded: 'تمت تعبئة كتالوج المرافق',
  searchMessages: 'بحث في الرسائل...',
  selected: 'محدد',
  bulkDelete: 'حذف المحدد',
  sectionBanner: 'الواجهة الرئيسية',
  sectionOverview: 'نبذة عن المجمع',
  chars: 'حرف',
  websiteLogo: 'شعار الموقع',
  logoHint: 'اختر صورة الشعار لرفعها مباشرة',
  removeLogo: 'حذف',
  logoUploading: 'جارٍ رفع الشعار...',
  iconPicker: 'اختيار الأيقونة',
  contactsSection: 'وسائل التواصل',
  inboxSection: 'الرسائل الواردة',
  active: 'نشط',
  inactive: 'غير نشط',
}

const en: AdminDictionary = {
  brand: 'Garden City LLC.',
  loginTitle: 'Admin Sign In',
  loginSubtitle: 'Manage website content and media',
  username: 'Username',
  password: 'Password',
  showPassword: 'Show',
  hidePassword: 'Hide',
  signIn: 'Sign In',
  signingIn: 'Signing in...',
  logout: 'Logout',
  invalidCredentials: 'Invalid username or password',
  dashboard: 'Admin Dashboard',
  tabs: {
    home: 'Home & Branding',
    about: 'About Us',
    accommodation: 'Accommodation',
    facilities: 'Facilities & Amenities',
    services: 'Our Services',
    dining: 'Dining',
    gallery: 'Gallery',
    contact: 'Contact & Inbox',
  },
  stats: {
    facilities: 'Facilities',
    services: 'Services',
    gallery: 'Gallery',
    unread: 'Unread',
    updated: 'Last Updated',
  },
  save: 'Save',
  saveAll: 'Save Changes',
  saving: 'Saving...',
  saved: 'Saved successfully',
  error: 'Something went wrong. Try again.',
  loading: 'Loading...',
  upload: 'Upload Image',
  uploading: 'Uploading...',
  remove: 'Remove',
  add: 'Add',
  edit: 'Edit',
  delete: 'Delete',
  cancel: 'Cancel',
  confirmDelete: 'Are you sure you want to delete this?',
  reorderUp: 'Up',
  reorderDown: 'Down',
  markRead: 'Mark as read',
  markUnread: 'Mark as unread',
  noMessages: 'No messages yet',
  noGallery: 'No gallery photos yet',
  noFacilities: 'No facilities yet — add one or seed defaults',
  noServices: 'No services yet — add a new service',
  noAccommodations: 'No accommodations yet — add a unit',
  noDining: 'No dining venues yet — add a restaurant or café',
  bannerPreview: 'Main banner preview',
  bannerImage: 'Main Banner Image',
  aboutImage: 'About page image',
  bilingualHint: 'Arabic / English',
  dropHint: 'Drag & drop images here, or choose images to upload',
  filterAll: 'Select all',
  filterUnread: 'Unread',
  securityTitle: 'Change Admin Credentials',
  securityHint: 'Update the dashboard username and password',
  newUsername: 'New username',
  newPassword: 'New password',
  confirmPassword: 'Confirm password',
  updateCredentials: 'Update Credentials',
  credentialsUpdated: 'Credentials updated successfully',
  passwordMismatch: 'Passwords do not match',
  unsaved: 'Unsaved Changes',
  restoreDefault: 'Restore Official Default Text',
  restored: 'Official default text restored',
  seedFacilities: 'Seed Facilities Catalog',
  seeded: 'Facilities catalog seeded',
  searchMessages: 'Search messages...',
  selected: 'selected',
  bulkDelete: 'Delete selected',
  sectionBanner: 'Main Banner',
  sectionOverview: 'About the Complex',
  chars: 'chars',
  websiteLogo: 'Website Logo',
  logoHint: 'Choose a logo image to upload',
  removeLogo: 'Remove',
  logoUploading: 'Uploading logo...',
  iconPicker: 'Choose icon',
  contactsSection: 'Contact Channels',
  inboxSection: 'Inbox',
  active: 'Active',
  inactive: 'Inactive',
}

export function getAdminDict(language: Language): AdminDictionary {
  return language === 'ar' ? ar : en
}
