/**
 * All user-facing Arabic copy in one place, plus the error translation map.
 * Keeping strings here (rather than inline in components) makes the RTL copy
 * auditable and easy to revisit when Gamification is added later.
 */

export const NETWORK_ERROR_MESSAGE =
  'تعذّر الاتصال بالخادم. تحقق من اتصالك ثم أعد المحاولة.';

/**
 * Maps known backend error messages (English) to Arabic. The backend is not
 * modified, so this is the single seam where server messages become user text.
 */
const SERVER_ERROR_MESSAGES: Record<string, string> = {
  'Title is required': 'العنوان مطلوب.',
  'Title cannot be empty': 'لا يمكن أن يكون العنوان فارغًا.',
  'Title must be a string': 'يجب أن يكون العنوان نصًا.',
  'Completed must be a boolean': 'قيمة حالة الإكمال غير صالحة.',
  'Todo not found': 'المهمة لم تعد موجودة.',
  "At least one of 'title' or 'completed' is required":
    'يجب إرسال حقل واحد على الأقل للتحديث.',
};

/** Translate a backend error message to Arabic, with a safe fallback. */
export function translateError(message: string): string {
  return SERVER_ERROR_MESSAGES[message] ?? 'حدث خطأ غير متوقع. حاول مرة أخرى.';
}

export const APP_TITLE = 'مهامي';
export const APP_SUBTITLE = 'نظّم يومك وابقَ على المسار الصحيح';

export const ADD_PLACEHOLDER = 'أضف مهمة جديدة…';
export const ADD_BUTTON = 'إضافة';
export const ADD_EMPTY_VALIDATION = 'اكتب عنوانًا للمهمة أولًا.';

export const FILTERS = {
  all: 'الكل',
  active: 'غير مكتملة',
  completed: 'مكتملة',
} as const;

export const EMPTY_STATES = {
  all: {
    title: 'لا توجد مهام بعد',
    body: 'ابدأ بإضافة أول مهمة لك.',
  },
  active: {
    title: 'لا توجد مهام غير مكتملة',
    body: 'كل المهام مكتملة، أحسنت!',
  },
  completed: {
    title: 'لا توجد مهام مكتملة',
    body: 'أنجز مهمة لتراها هنا.',
  },
} as const;

export const LOAD_ERROR_TITLE = 'تعذّر تحميل المهام';
export const RETRY = 'إعادة المحاولة';

export const EDIT = 'تعديل';
export const DELETE = 'حذف';
export const EDIT_EMPTY_VALIDATION = 'لا يمكن حفظ عنوان فارغ.';

export const TOASTS = {
  added: 'أُضيفت المهمة.',
  removed: 'حُذفت المهمة.',
  editSaved: 'حُفظ العنوان.',
  addFailed: 'تعذّرت إضافة المهمة.',
  toggleFailed: 'تعذّر تحديث حالة المهمة، تم التراجع.',
  editFailed: 'تعذّر حفظ العنوان، تم التراجع.',
  deleteFailed: 'تعذّر حذف المهمة، تمت استعادتها.',
} as const;

/** Pluralized task count for the header. */
export function taskCountLabel(count: number): string {
  return count === 1 ? 'مهمة واحدة' : `${count} مهام`;
}
