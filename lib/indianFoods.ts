import ifctRaw from "../data/ifct2017Foods.json";
import { DietaryPreference } from "../types/fitness";

export interface IndianFoodItem {
  code: string;
  name: string;
  localNames: string;
  group: string;
  tags: string;
  /** Per 100 g values */
  kcal: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  calciumMg: number;
  ironMg: number;
  vitCMg: number;
  defaultServingLabel: string;
  defaultServingGrams: number;
  isCookedDish?: boolean;
}

export interface CalculatedFoodNutrients {
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  calciumMg: number;
  ironMg: number;
  vitCMg: number;
}

/**
 * Household cooked Indian dishes calibrated per 100 g with natural serving weights.
 * Derived from standard IFCT 2017 ingredients & home-cooked moisture/oil ratios.
 */
const COOKED_INDIAN_DISHES: IndianFoodItem[] = [
  {
    code: "IND-ROTI",
    name: "Whole Wheat Roti / Chapati",
    localNames: "H. Roti, Chapati, Phulka, Fulka",
    group: "Cooked Breads",
    tags: "vegetarian veg",
    kcal: 297,
    protein: 9.6,
    carbs: 59.0,
    fats: 2.2,
    fiber: 8.5,
    calciumMg: 32,
    ironMg: 3.8,
    vitCMg: 0,
    defaultServingLabel: "1 medium roti (35 g)",
    defaultServingGrams: 35,
    isCookedDish: true,
  },
  {
    code: "IND-PARATHA",
    name: "Aloo Paratha (Home Style)",
    localNames: "H. Aloo Paratha, Stuffed Paratha",
    group: "Cooked Breads",
    tags: "vegetarian",
    kcal: 265,
    protein: 6.2,
    carbs: 42.5,
    fats: 7.8,
    fiber: 4.1,
    calciumMg: 26,
    ironMg: 2.1,
    vitCMg: 4.5,
    defaultServingLabel: "1 paratha (90 g)",
    defaultServingGrams: 90,
    isCookedDish: true,
  },
  {
    code: "IND-DAL-TADKA",
    name: "Dal Tadka (Toor / Arhar Dal, Cooked)",
    localNames: "H. Dal Tadka, Arhar Dal, Yellow Dal, Toor Dal",
    group: "Cooked Dals & Curries",
    tags: "vegetarian veg",
    kcal: 112,
    protein: 6.1,
    carbs: 15.8,
    fats: 2.8,
    fiber: 3.2,
    calciumMg: 24,
    ironMg: 1.6,
    vitCMg: 2.2,
    defaultServingLabel: "1 katori (150 g)",
    defaultServingGrams: 150,
    isCookedDish: true,
  },
  {
    code: "IND-MOONG-DAL",
    name: "Moong Dal (Yellow Split, Cooked)",
    localNames: "H. Moong Dal, Pasi Paruppu, Pesara Pappu",
    group: "Cooked Dals & Curries",
    tags: "vegetarian veg",
    kcal: 104,
    protein: 6.8,
    carbs: 15.2,
    fats: 1.8,
    fiber: 2.9,
    calciumMg: 22,
    ironMg: 1.5,
    vitCMg: 1.5,
    defaultServingLabel: "1 katori (150 g)",
    defaultServingGrams: 150,
    isCookedDish: true,
  },
  {
    code: "IND-RAJMA",
    name: "Rajma Masala (Kidney Bean Curry)",
    localNames: "H. Rajma, Kidney Beans Curry",
    group: "Cooked Dals & Curries",
    tags: "vegetarian veg",
    kcal: 128,
    protein: 6.9,
    carbs: 19.4,
    fats: 2.6,
    fiber: 5.4,
    calciumMg: 38,
    ironMg: 2.2,
    vitCMg: 3.5,
    defaultServingLabel: "1 katori (160 g)",
    defaultServingGrams: 160,
    isCookedDish: true,
  },
  {
    code: "IND-CHOLE",
    name: "Chole / Chana Masala (Chickpea Curry)",
    localNames: "H. Chole, Kabuli Chana, Chana Masala",
    group: "Cooked Dals & Curries",
    tags: "vegetarian veg",
    kcal: 142,
    protein: 6.8,
    carbs: 20.5,
    fats: 3.5,
    fiber: 5.8,
    calciumMg: 46,
    ironMg: 2.4,
    vitCMg: 4.0,
    defaultServingLabel: "1 katori (160 g)",
    defaultServingGrams: 160,
    isCookedDish: true,
  },
  {
    code: "IND-RICE",
    name: "Steamed White Rice (Cooked)",
    localNames: "H. Chawal, Bhaat, Tam. Sadam, Tel. Annam",
    group: "Cooked Grains",
    tags: "vegetarian veg",
    kcal: 130,
    protein: 2.7,
    carbs: 28.2,
    fats: 0.3,
    fiber: 0.4,
    calciumMg: 10,
    ironMg: 0.3,
    vitCMg: 0,
    defaultServingLabel: "1 katori (150 g)",
    defaultServingGrams: 150,
    isCookedDish: true,
  },
  {
    code: "IND-BROWN-RICE",
    name: "Steamed Brown Rice (Cooked)",
    localNames: "H. Brown Chawal, Hand-pounded Rice",
    group: "Cooked Grains",
    tags: "vegetarian veg",
    kcal: 123,
    protein: 2.7,
    carbs: 25.6,
    fats: 1.0,
    fiber: 1.8,
    calciumMg: 12,
    ironMg: 0.6,
    vitCMg: 0,
    defaultServingLabel: "1 katori (150 g)",
    defaultServingGrams: 150,
    isCookedDish: true,
  },
  {
    code: "IND-KHICHDI",
    name: "Moong Dal Khichdi (Home Style)",
    localNames: "H. Khichdi, B. Khichuri, G. Khichadi",
    group: "Cooked Grains",
    tags: "vegetarian veg",
    kcal: 124,
    protein: 4.6,
    carbs: 21.0,
    fats: 2.4,
    fiber: 2.2,
    calciumMg: 18,
    ironMg: 1.0,
    vitCMg: 1.0,
    defaultServingLabel: "1 bowl (200 g)",
    defaultServingGrams: 200,
    isCookedDish: true,
  },
  {
    code: "IND-POHA",
    name: "Kanda / Vegetable Poha",
    localNames: "H. Poha, Flattened Rice, Mar. Pohe, Aval",
    group: "Indian Breakfast",
    tags: "vegetarian veg",
    kcal: 145,
    protein: 3.1,
    carbs: 25.8,
    fats: 3.2,
    fiber: 1.9,
    calciumMg: 16,
    ironMg: 1.8,
    vitCMg: 6.5,
    defaultServingLabel: "1 plate (180 g)",
    defaultServingGrams: 180,
    isCookedDish: true,
  },
  {
    code: "IND-UPMA",
    name: "Rava / Suji Upma",
    localNames: "H. Upma, Suji Upma, Tam. Uppuma",
    group: "Indian Breakfast",
    tags: "vegetarian veg",
    kcal: 152,
    protein: 3.8,
    carbs: 24.5,
    fats: 4.2,
    fiber: 1.7,
    calciumMg: 18,
    ironMg: 1.1,
    vitCMg: 3.0,
    defaultServingLabel: "1 bowl (160 g)",
    defaultServingGrams: 160,
    isCookedDish: true,
  },
  {
    code: "IND-IDLI",
    name: "Steamed Idli",
    localNames: "Tam. Idli, Tel. Idly, South Indian Idli",
    group: "Indian Breakfast",
    tags: "vegetarian veg",
    kcal: 146,
    protein: 4.8,
    carbs: 29.8,
    fats: 0.6,
    fiber: 1.4,
    calciumMg: 15,
    ironMg: 0.8,
    vitCMg: 0,
    defaultServingLabel: "2 pieces (100 g)",
    defaultServingGrams: 100,
    isCookedDish: true,
  },
  {
    code: "IND-DOSA",
    name: "Plain Dosa (Crisp)",
    localNames: "Tam. Dosai, Dosa, Sada Dosa",
    group: "Indian Breakfast",
    tags: "vegetarian veg",
    kcal: 185,
    protein: 4.6,
    carbs: 31.2,
    fats: 4.5,
    fiber: 1.6,
    calciumMg: 18,
    ironMg: 1.0,
    vitCMg: 0,
    defaultServingLabel: "1 medium dosa (90 g)",
    defaultServingGrams: 90,
    isCookedDish: true,
  },
  {
    code: "IND-MASALA-DOSA",
    name: "Masala Dosa",
    localNames: "Masala Dosai, Potato Stuffed Dosa",
    group: "Indian Breakfast",
    tags: "vegetarian veg",
    kcal: 178,
    protein: 4.0,
    carbs: 27.6,
    fats: 5.6,
    fiber: 2.1,
    calciumMg: 20,
    ironMg: 1.1,
    vitCMg: 5.5,
    defaultServingLabel: "1 masala dosa (190 g)",
    defaultServingGrams: 190,
    isCookedDish: true,
  },
  {
    code: "IND-SAMBAR",
    name: "Sambar (Toor Dal & Mixed Veg)",
    localNames: "Tam. Sambar, Sambhar, Tel. Pappu Charu",
    group: "Cooked Dals & Curries",
    tags: "vegetarian veg",
    kcal: 68,
    protein: 3.4,
    carbs: 9.8,
    fats: 1.6,
    fiber: 2.5,
    calciumMg: 32,
    ironMg: 1.2,
    vitCMg: 8.5,
    defaultServingLabel: "1 katori (150 g)",
    defaultServingGrams: 150,
    isCookedDish: true,
  },
  {
    code: "IND-BESAN-CHILLA",
    name: "Besan Chilla (Gram Flour Crepe)",
    localNames: "H. Besan Chilla, Pudla",
    group: "Indian Breakfast",
    tags: "vegetarian veg",
    kcal: 204,
    protein: 10.6,
    carbs: 26.8,
    fats: 5.9,
    fiber: 5.2,
    calciumMg: 36,
    ironMg: 2.7,
    vitCMg: 2.0,
    defaultServingLabel: "2 chillas (110 g)",
    defaultServingGrams: 110,
    isCookedDish: true,
  },
  {
    code: "IND-PANEER-BHURJI",
    name: "Paneer Bhurji (Home Style)",
    localNames: "H. Paneer Bhurji, Scrambled Cottage Cheese",
    group: "High-Protein Indian",
    tags: "vegetarian keto",
    kcal: 235,
    protein: 15.2,
    carbs: 6.4,
    fats: 16.5,
    fiber: 1.2,
    calciumMg: 350,
    ironMg: 1.1,
    vitCMg: 6.0,
    defaultServingLabel: "1 katori (130 g)",
    defaultServingGrams: 130,
    isCookedDish: true,
  },
  {
    code: "IND-PALAK-PANEER",
    name: "Palak Paneer",
    localNames: "H. Palak Paneer, Spinach Cottage Cheese",
    group: "High-Protein Indian",
    tags: "vegetarian keto",
    kcal: 156,
    protein: 9.2,
    carbs: 6.2,
    fats: 10.6,
    fiber: 2.3,
    calciumMg: 215,
    ironMg: 2.4,
    vitCMg: 14.0,
    defaultServingLabel: "1 katori (160 g)",
    defaultServingGrams: 160,
    isCookedDish: true,
  },
  {
    code: "IND-CURD",
    name: "Fresh Curd / Dahi (Whole Milk)",
    localNames: "H. Dahi, Yogurt, Tam. Thayir, Tel. Perugu",
    group: "Milk and Milk Products",
    tags: "vegetarian keto",
    kcal: 62,
    protein: 3.5,
    carbs: 4.8,
    fats: 3.2,
    fiber: 0,
    calciumMg: 149,
    ironMg: 0.2,
    vitCMg: 1.0,
    defaultServingLabel: "1 katori (150 g)",
    defaultServingGrams: 150,
    isCookedDish: true,
  },
  {
    code: "IND-CHAAS",
    name: "Spiced Buttermilk / Chaas",
    localNames: "H. Chaas, Mattha, Tam. Mor, Majjige",
    group: "Milk and Milk Products",
    tags: "vegetarian keto",
    kcal: 28,
    protein: 1.7,
    carbs: 2.6,
    fats: 1.1,
    fiber: 0.1,
    calciumMg: 72,
    ironMg: 0.1,
    vitCMg: 0.6,
    defaultServingLabel: "1 glass (250 g)",
    defaultServingGrams: 250,
    isCookedDish: true,
  },
  {
    code: "IND-SOYA-CHUNKS",
    name: "Boiled Soya Chunks (Nutrela)",
    localNames: "H. Soya Badi, Soy Chunks, Meal Maker",
    group: "High-Protein Indian",
    tags: "vegetarian veg",
    kcal: 118,
    protein: 17.8,
    carbs: 11.2,
    fats: 0.3,
    fiber: 4.4,
    calciumMg: 118,
    ironMg: 3.5,
    vitCMg: 0,
    defaultServingLabel: "1 bowl boiled (120 g)",
    defaultServingGrams: 120,
    isCookedDish: true,
  },
  {
    code: "IND-BOILED-EGG",
    name: "Boiled Whole Egg",
    localNames: "H. Ubla Anda, Egg",
    group: "High-Protein Indian",
    tags: "eggetarian keto",
    kcal: 143,
    protein: 12.6,
    carbs: 0.8,
    fats: 9.7,
    fiber: 0,
    calciumMg: 50,
    ironMg: 1.8,
    vitCMg: 0,
    defaultServingLabel: "2 whole eggs (100 g)",
    defaultServingGrams: 100,
    isCookedDish: true,
  },
  {
    code: "IND-EGG-BHURJI",
    name: "Indian Egg Bhurji",
    localNames: "H. Anda Bhurji, Masala Scrambled Eggs",
    group: "High-Protein Indian",
    tags: "eggetarian keto",
    kcal: 168,
    protein: 11.8,
    carbs: 3.2,
    fats: 12.0,
    fiber: 0.8,
    calciumMg: 48,
    ironMg: 1.9,
    vitCMg: 4.5,
    defaultServingLabel: "2-egg serving (130 g)",
    defaultServingGrams: 130,
    isCookedDish: true,
  },
  {
    code: "IND-CHICKEN-CURRY",
    name: "Home-Style Chicken Curry",
    localNames: "H. Murg Curry, Chicken Gravy",
    group: "High-Protein Indian",
    tags: "non_veg keto",
    kcal: 148,
    protein: 16.8,
    carbs: 4.6,
    fats: 6.8,
    fiber: 1.1,
    calciumMg: 24,
    ironMg: 1.3,
    vitCMg: 3.2,
    defaultServingLabel: "1 bowl (180 g)",
    defaultServingGrams: 180,
    isCookedDish: true,
  },
  {
    code: "IND-TANDOORI-CHICKEN",
    name: "Tandoori Chicken (Skinless)",
    localNames: "H. Chicken Tikka, Tandoori Murg",
    group: "High-Protein Indian",
    tags: "non_veg keto",
    kcal: 158,
    protein: 23.4,
    carbs: 2.8,
    fats: 5.6,
    fiber: 0.4,
    calciumMg: 28,
    ironMg: 1.2,
    vitCMg: 2.0,
    defaultServingLabel: "1 serving (150 g)",
    defaultServingGrams: 150,
    isCookedDish: true,
  },
  {
    code: "IND-SPROUTS",
    name: "Moong Sprouts Chaat",
    localNames: "H. Ankurit Moong, Sprouted Green Gram",
    group: "High-Protein Indian",
    tags: "vegetarian veg",
    kcal: 86,
    protein: 6.8,
    carbs: 13.5,
    fats: 0.5,
    fiber: 4.2,
    calciumMg: 28,
    ironMg: 1.9,
    vitCMg: 16.5,
    defaultServingLabel: "1 bowl (120 g)",
    defaultServingGrams: 120,
    isCookedDish: true,
  },
];

const IFCT_ITEMS: IndianFoodItem[] = (
  ifctRaw as Array<{
    code: string;
    name: string;
    localNames: string;
    group: string;
    tags: string;
    kcal: number;
    protein: number;
    carbs: number;
    fats: number;
    fiber: number;
    calciumMg: number;
    ironMg: number;
    vitCMg: number;
  }>
).map((row) => ({
  ...row,
  defaultServingLabel: "100 g (IFCT lab basis)",
  defaultServingGrams: 100,
  isCookedDish: false,
}));

export const ALL_INDIAN_FOODS: IndianFoodItem[] = [
  ...COOKED_INDIAN_DISHES,
  ...IFCT_ITEMS,
];

function matchesDiet(tags: string, diet?: DietaryPreference): boolean {
  if (!diet || diet === "non_veg") return true;
  const lower = tags.toLowerCase();
  if (diet === "vegetarian") {
    return lower.includes("vegetarian") || lower.includes("veg");
  }
  if (diet === "vegan") {
    return /\bveg\b/.test(lower);
  }
  if (diet === "keto") {
    return true; // Show matches cleanly while prioritizing low-carb items
  }
  return true;
}

/**
 * Searches 560+ IFCT 2017 & cooked Indian dishes by English name, Hindi/regional names, or group.
 */
export function searchIndianFoods(
  query: string,
  diet?: DietaryPreference,
  limit = 14
): IndianFoodItem[] {
  const q = query.trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];

  const scored: { item: IndianFoodItem; score: number }[] = [];

  for (const item of ALL_INDIAN_FOODS) {
    if (!matchesDiet(item.tags, diet)) continue;

    if (tokens.length === 0) {
      scored.push({
        item,
        score: (item.isCookedDish ? 100 : 10) + item.protein,
      });
      continue;
    }

    const nameLower = item.name.toLowerCase();
    const localLower = item.localNames.toLowerCase();
    const groupLower = item.group.toLowerCase();
    const haystack = `${nameLower} ${localLower} ${groupLower} ${item.code.toLowerCase()}`;

    if (!tokens.every((t) => haystack.includes(t))) continue;

    let score = item.isCookedDish ? 40 : 0;
    if (nameLower === q) score += 120;
    else if (nameLower.startsWith(q)) score += 75;
    else if (nameLower.includes(q)) score += 45;
    else if (localLower.includes(q)) score += 30;

    if (diet === "keto" && item.carbs <= 10) score += 20;

    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}

/**
 * Scales per-100g calories, macros, and key micronutrients to the requested gram weight.
 */
export function calculateFoodNutrition(
  food: IndianFoodItem,
  grams: number
): CalculatedFoodNutrients {
  const safeGrams = Math.max(1, Math.min(2000, Number(grams) || 0));
  const factor = safeGrams / 100;
  const r1 = (n: number) => Math.round(n * factor * 10) / 10;

  return {
    grams: Math.round(safeGrams),
    kcal: Math.round(food.kcal * factor),
    protein: r1(food.protein),
    carbs: r1(food.carbs),
    fats: r1(food.fats),
    fiber: r1(food.fiber),
    calciumMg: Math.round(food.calciumMg * factor),
    ironMg: r1(food.ironMg),
    vitCMg: r1(food.vitCMg),
  };
}
