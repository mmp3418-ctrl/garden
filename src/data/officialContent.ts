import type { FacilityRow, ServiceRow, SiteSettings } from '../types'

/** Official residential-complex copy used for restore / seed actions. */
export const OFFICIAL_TEXT = {
  site_name: 'Garden City LLC.',
  hero_title_ar: 'وصف المرافق الترفيهية والخدمات المتوفرة بالمجمع السكني',
  hero_title_en:
    'Description of Recreational Facilities and Available Services in the Residential Complex',
  hero_subtitle_ar:
    'يستفيد المجمع من وجود حوالي أربعة مداخل، وطرق داخلية مرصوفة، وإنارة للشوارع في جميع أنحاء العقار. كما تتوفر مواقف للسيارات تستوعب حوالي 16 سيارة.',
  hero_subtitle_en:
    'The complex benefits from approximately four entrances, paved internal roads, and street lighting throughout the property. Parking spaces accommodating around 16 cars are also available.',
  about_title_ar: 'نبذة عن المجمع',
  about_title_en: 'About the Complex',
  about_subtitle_ar: 'مجمع سكني متكامل في طرابلس',
  about_subtitle_en: 'An integrated residential complex in Tripoli',
  about_text_ar:
    'يوفر مجمع Garden City LLC. مجموعة واسعة من المرافق والخدمات المصممة للراحة والاستجمام والعمل.',
  about_text_en:
    'Garden City LLC. offers a wide range of facilities and amenities designed for comfort, leisure, and business.',
  vision_ar: 'أن نكون الوجهة السكنية والضيافية المفضلة في ليبيا.',
  vision_en: 'To be Libya’s preferred residential and hospitality destination.',
  mission_ar: 'تقديم تجربة إقامة متكاملة بخدمات عالية الجودة لضيوفنا وسكاننا.',
  mission_en: 'Deliver a complete stay experience with high-quality services for guests and residents.',
} as const

export type OfficialTextKey = keyof typeof OFFICIAL_TEXT

export const officialSettingsDefaults: SiteSettings = {
  id: '1',
  site_name: OFFICIAL_TEXT.site_name,
  logo_url: null,
  hero_title_ar: OFFICIAL_TEXT.hero_title_ar,
  hero_title_en: OFFICIAL_TEXT.hero_title_en,
  hero_subtitle_ar: OFFICIAL_TEXT.hero_subtitle_ar,
  hero_subtitle_en: OFFICIAL_TEXT.hero_subtitle_en,
  hero_bg_url: null,
  about_title_ar: OFFICIAL_TEXT.about_title_ar,
  about_title_en: OFFICIAL_TEXT.about_title_en,
  about_subtitle_ar: OFFICIAL_TEXT.about_subtitle_ar,
  about_subtitle_en: OFFICIAL_TEXT.about_subtitle_en,
  about_text_ar: OFFICIAL_TEXT.about_text_ar,
  about_text_en: OFFICIAL_TEXT.about_text_en,
  about_image_url: null,
  vision_ar: OFFICIAL_TEXT.vision_ar,
  vision_en: OFFICIAL_TEXT.vision_en,
  mission_ar: OFFICIAL_TEXT.mission_ar,
  mission_en: OFFICIAL_TEXT.mission_en,
  updated_at: new Date().toISOString(),
}

type FacilitySeed = Pick<
  FacilityRow,
  'name_ar' | 'name_en' | 'description_ar' | 'description_en' | 'icon' | 'image_url' | 'is_active' | 'sort_order'
>

/** Classic recreational facilities (kept for continuity). */
const CLASSIC_FACILITIES: FacilitySeed[] = [
  {
    name_ar: 'حوضا سباحة',
    name_en: 'Two Swimming Pools',
    description_ar: 'حوض للأطفال وآخر قريب من المقاس الأولمبي.',
    description_en: 'A children’s pool and another near Olympic size.',
    icon: 'Waves',
    image_url: null,
    is_active: true,
    sort_order: 1,
  },
  {
    name_ar: 'جلسات ومنطقة شواء',
    name_en: 'Poolside Seating & BBQ',
    description_ar: 'جلسات واسعة ومنطقة شواء مظللة.',
    description_en: 'Spacious seating with a shaded BBQ area.',
    icon: 'Flame',
    image_url: null,
    is_active: true,
    sort_order: 2,
  },
  {
    name_ar: 'كافتيريا',
    name_en: 'Cafeteria',
    description_ar: 'كافتيريا بإطلالة وشرفة واسعة.',
    description_en: 'Cafeteria with a spacious terrace.',
    icon: 'Coffee',
    image_url: null,
    is_active: true,
    sort_order: 3,
  },
  {
    name_ar: 'مغسلة',
    name_en: 'Laundry',
    description_ar: 'خدمة مغسلة داخل المجمع.',
    description_en: 'On-site laundry service.',
    icon: 'Shirt',
    image_url: null,
    is_active: true,
    sort_order: 4,
  },
]

const EXTENDED_FACILITIES: FacilitySeed[] = [
  {
    name_ar: 'مطعم',
    name_en: 'Restaurant',
    description_ar: 'مطعم داخل المجمع.',
    description_en: 'On-site restaurant.',
    icon: 'UtensilsCrossed',
    image_url: null,
    is_active: true,
    sort_order: 5,
  },
  {
    name_ar: 'غرف فندقية',
    name_en: 'Hotel Rooms',
    description_ar: 'غرف للإقامة القصيرة.',
    description_en: 'Short-stay rooms.',
    icon: 'BedDouble',
    image_url: null,
    is_active: true,
    sort_order: 6,
  },
  {
    name_ar: 'مواقف سيارات',
    name_en: 'Parking',
    description_ar: 'مواقف تستوعب حوالي 16 سيارة.',
    description_en: 'Parking for about 16 cars.',
    icon: 'Car',
    image_url: null,
    is_active: true,
    sort_order: 7,
  },
  {
    name_ar: 'واي فاي',
    name_en: 'Wi‑Fi',
    description_ar: 'اتصال لاسلكي في المرافق العامة.',
    description_en: 'Wireless connectivity in common areas.',
    icon: 'Wifi',
    image_url: null,
    is_active: true,
    sort_order: 8,
  },
  {
    name_ar: 'استقبال',
    name_en: 'Reception',
    description_ar: 'مكتب استقبال وخدمة نزلاء.',
    description_en: 'Reception and guest services.',
    icon: 'ConciergeBell',
    image_url: null,
    is_active: true,
    sort_order: 9,
  },
  {
    name_ar: 'قاعة اجتماعات',
    name_en: 'Meeting Hall',
    description_ar: 'قاعة للفعاليات والاجتماعات.',
    description_en: 'Hall for events and meetings.',
    icon: 'Users',
    image_url: null,
    is_active: true,
    sort_order: 10,
  },
  {
    name_ar: 'تكييف مركزي',
    name_en: 'Central AC',
    description_ar: 'تبريد مركزي في المرافق.',
    description_en: 'Central cooling across facilities.',
    icon: 'Wind',
    image_url: null,
    is_active: true,
    sort_order: 11,
  },
]

export const OFFICIAL_FACILITIES: FacilitySeed[] = [...CLASSIC_FACILITIES, ...EXTENDED_FACILITIES]

type ServiceSeed = Pick<
  ServiceRow,
  | 'title_ar'
  | 'title_en'
  | 'description_ar'
  | 'description_en'
  | 'icon'
  | 'image_url'
  | 'is_active'
  | 'sort_order'
>

export const OFFICIAL_SERVICES: ServiceSeed[] = [
  {
    title_ar: 'صيانة',
    title_en: 'Maintenance',
    description_ar: 'صيانة دورية للمرافق.',
    description_en: 'Routine facility maintenance.',
    icon: 'Wrench',
    image_url: null,
    is_active: true,
    sort_order: 1,
  },
  {
    title_ar: 'أمن وحراسة',
    title_en: 'Security',
    description_ar: 'حراسة على مدار الساعة.',
    description_en: 'Around-the-clock security.',
    icon: 'Shield',
    image_url: null,
    is_active: true,
    sort_order: 2,
  },
  {
    title_ar: 'نظافة',
    title_en: 'Housekeeping',
    description_ar: 'خدمات نظافة عامة.',
    description_en: 'General housekeeping services.',
    icon: 'Sparkles',
    image_url: null,
    is_active: true,
    sort_order: 3,
  },
]
