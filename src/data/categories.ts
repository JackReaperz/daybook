import type { BusinessCategory, CategoryKey } from '../types';

export const BUSINESS_CATEGORIES: BusinessCategory[] = [
  {
    key: 'clinic',
    icon: 'stethoscope',
    name: 'Clinic / GP',
    score: 95,
    why: 'High income, Muslim majority, family dependants',
    osmTags: [
      { key: 'amenity', value: 'clinic' },
      { key: 'amenity', value: 'doctors' },
    ],
  },
  {
    key: 'dental',
    icon: 'smile',
    name: 'Dental Clinic',
    score: 93,
    why: 'Professional income, often sole operator risk',
    osmTags: [{ key: 'amenity', value: 'dentist' }],
  },
  {
    key: 'lawfirm',
    icon: 'scale',
    name: 'Law Firm',
    score: 91,
    why: 'High earners, key-person risk, aware of risk management',
    osmTags: [{ key: 'office', value: 'lawyer' }],
  },
  {
    key: 'accounting',
    icon: 'calculator',
    name: 'Accounting Firm',
    score: 90,
    why: 'Financial literacy, recommend protection to own clients',
    osmTags: [
      { key: 'office', value: 'accountant' },
      { key: 'office', value: 'tax_advisor' },
    ],
  },
  {
    key: 'pharmacy',
    icon: 'pill',
    name: 'Pharmacy',
    score: 88,
    why: 'Healthcare owner, regulated, stable income',
    osmTags: [{ key: 'amenity', value: 'pharmacy' }],
  },
  {
    key: 'optical',
    icon: 'glasses',
    name: 'Optical / Optometrist',
    score: 87,
    why: 'Professional, fixed location, often family-run',
    osmTags: [{ key: 'shop', value: 'optician' }],
  },
  {
    key: 'property',
    icon: 'building-2',
    name: 'Property / Real Estate',
    score: 85,
    why: 'Commission income, no employer benefits, high earner',
    osmTags: [{ key: 'office', value: 'estate_agent' }],
  },
  {
    key: 'nursery',
    icon: 'graduation-cap',
    name: 'Nursery / Tuition',
    score: 84,
    why: 'Owner-operated, community trust, family values align',
    osmTags: [
      { key: 'amenity', value: 'kindergarten' },
      { key: 'amenity', value: 'childcare' },
    ],
  },
  {
    key: 'vet',
    icon: 'paw-print',
    name: 'Veterinary',
    score: 83,
    why: 'Professional risk, emotional decision makers',
    osmTags: [{ key: 'amenity', value: 'veterinary' }],
  },
  {
    key: 'gym',
    icon: 'dumbbell',
    name: 'Gym / Fitness',
    score: 80,
    why: 'Health-conscious, owner-operator, income fluctuates',
    osmTags: [{ key: 'leisure', value: 'fitness_centre' }],
  },
  {
    key: 'salon',
    icon: 'scissors',
    name: 'Salon / Beauty',
    score: 78,
    why: 'Female Muslim owners, family breadwinners, relatable',
    osmTags: [
      { key: 'shop', value: 'hairdresser' },
      { key: 'shop', value: 'beauty' },
    ],
  },
  {
    key: 'workshop',
    icon: 'wrench',
    name: 'Auto Workshop',
    score: 75,
    why: 'Business owner, physical risk, often no coverage',
    osmTags: [{ key: 'shop', value: 'car_repair' }],
  },
  {
    key: 'restaurant',
    icon: 'utensils',
    name: 'Restaurant / Cafe',
    score: 72,
    why: 'SME owner, staff dependency, high turnover risk',
    osmTags: [
      { key: 'amenity', value: 'restaurant' },
      { key: 'amenity', value: 'cafe' },
    ],
  },
  {
    key: 'retail',
    icon: 'shopping-bag',
    name: 'Retail Shop',
    score: 68,
    why: 'Business owner, family income dependent on one person',
    osmTags: [{ key: 'shop', value: 'clothes' }],
  },
  {
    key: 'other',
    icon: 'briefcase',
    name: 'Other Business',
    score: 65,
    why: 'General Malaysian SME owner or self-employed professional',
    osmTags: [],
  },
];

export const CATEGORY_MAP: Record<CategoryKey, BusinessCategory> = BUSINESS_CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.key] = cat;
    return acc;
  },
  {} as Record<CategoryKey, BusinessCategory>,
);
