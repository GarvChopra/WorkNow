import type { SkillCategory, SkillDefinition } from "@/types/domain";

// Strictly the 6 approved MVP professions.
// Do NOT add medical, emergency, corporate, or extra categories in MVP v1.
export const APPROVED_CATEGORIES: SkillDefinition[] = [
  {
    slug: "carpenter",
    nameEn: "Carpenter",
    nameHi: "बढ़ई",
    descriptionEn: "Furniture assembly, door repair, wooden fittings",
    descriptionHi: "फर्नीचर असेंबली, दरवाजा मरम्मत, लकड़ी का काम",
    iconName: "Hammer",
    isActive: true,
    sortOrder: 1,
  },
  {
    slug: "general_helper",
    nameEn: "General Helper",
    nameHi: "सामान्य सहायक",
    descriptionEn: "Site support, packing, cleaning, shop assistance",
    descriptionHi: "साइट सहायता, पैकिंग, सफाई और दुकान सहयोग",
    iconName: "Users",
    isActive: true,
    sortOrder: 2,
  },
  {
    slug: "painter",
    nameEn: "Painter",
    nameHi: "पेंटर",
    descriptionEn: "Wall painting, touch-ups, primer and polish",
    descriptionHi: "दीवार पेंटिंग, टच-अप, प्राइमर और पॉलिश",
    iconName: "Paintbrush",
    isActive: true,
    sortOrder: 3,
  },
  {
    slug: "plumber",
    nameEn: "Plumber",
    nameHi: "प्लंबर",
    descriptionEn: "Pipe leaks, tap fitting, bathroom and tank repair",
    descriptionHi: "पाइप लीकेज, नल फिटिंग, बाथरूम और टैंक मरम्मत",
    iconName: "Wrench",
    isActive: true,
    sortOrder: 4,
  },
  {
    slug: "electrician",
    nameEn: "Electrician",
    nameHi: "इलेक्ट्रीशियन",
    descriptionEn: "Switchboard repair, fan/light fitting, wiring checks",
    descriptionHi: "स्विचबोर्ड मरम्मत, पंखा/लाइट फिटिंग, वायरिंग जांच",
    iconName: "Zap",
    isActive: true,
    sortOrder: 5,
  },
  {
    slug: "loading_unloading",
    nameEn: "Loading & Unloading",
    nameHi: "लोडिंग और अनलोडिंग",
    descriptionEn: "Goods loading, truck unloading, warehouse shifting",
    descriptionHi: "सामान लोडिंग, ट्रक अनलोडिंग, गोदाम शिफ्टिंग",
    iconName: "Package",
    isActive: true,
    sortOrder: 6,
  },
];

export const APPROVED_CATEGORY_SLUGS: SkillCategory[] = APPROVED_CATEGORIES.map((c) => c.slug);

export function getCategoryBySlug(slug: SkillCategory): SkillDefinition {
  const found = APPROVED_CATEGORIES.find((c) => c.slug === slug);
  if (!found) {
    throw new Error(`Unsupported skill category: ${slug}`);
  }
  return found;
}

export function getCategoryLabel(slug: SkillCategory, lang: "en" | "hi" = "en"): string {
  const cat = getCategoryBySlug(slug);
  return lang === "hi" ? cat.nameHi : cat.nameEn;
}
