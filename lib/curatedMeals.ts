import {
  BiometricStats,
  DietaryPreference,
  UserProfile,
} from "../types/fitness";

export interface CuratedMeal {
  id: string;
  slot: "Breakfast" | "Lunch" | "Snack" | "Dinner";
  name: string;
  description: string;
  prepTime: string;
  kcal: number;
  protein: number;
  carbs: number;
  fats: number;
  fitsRemainingBudget: boolean;
}

interface MealTemplate {
  slot: CuratedMeal["slot"];
  name: string;
  description: string;
  prepTime: string;
  shareOfCalories: number;
  proteinRatio: number;
  carbRatio: number;
  fatRatio: number;
}

const MEAL_LIBRARY: Record<DietaryPreference, MealTemplate[]> = {
  non_veg: [
    {
      slot: "Breakfast",
      name: "Egg White & Whole-Egg Scramble with Rolled Oats",
      description: "Whole eggs + whites, toasted oats, berries & black coffee",
      prepTime: "10 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.3,
      carbRatio: 0.45,
      fatRatio: 0.25,
    },
    {
      slot: "Lunch",
      name: "Grilled Chicken & Quinoa Power Bowl",
      description: "Herb chicken breast, roasted sweet potato, greens & olive drizzle",
      prepTime: "15 min",
      shareOfCalories: 0.35,
      proteinRatio: 0.34,
      carbRatio: 0.44,
      fatRatio: 0.22,
    },
    {
      slot: "Snack",
      name: "Greek Yogurt, Whey & Almonds",
      description: "High-protein yogurt whip with slivered almonds",
      prepTime: "3 min",
      shareOfCalories: 0.15,
      proteinRatio: 0.42,
      carbRatio: 0.28,
      fatRatio: 0.3,
    },
    {
      slot: "Dinner",
      name: "Seared Salmon with Steamed Rice & Greens",
      description: "Wild salmon fillet, jasmine rice, broccolini & lemon zest",
      prepTime: "18 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.3,
      carbRatio: 0.42,
      fatRatio: 0.28,
    },
  ],
  vegetarian: [
    {
      slot: "Breakfast",
      name: "Greek Yogurt Protein Oats & Chia",
      description: "Strained yogurt, oats, chia seeds & sliced banana",
      prepTime: "5 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.28,
      carbRatio: 0.5,
      fatRatio: 0.22,
    },
    {
      slot: "Lunch",
      name: "Paneer Tikka & Brown Rice Bowl",
      description: "Charred low-fat paneer, spiced chickpeas, salad & rice",
      prepTime: "15 min",
      shareOfCalories: 0.35,
      proteinRatio: 0.32,
      carbRatio: 0.44,
      fatRatio: 0.24,
    },
    {
      slot: "Snack",
      name: "Whey Shake & Roasted Foxnuts / Walnuts",
      description: "Fast-digesting protein shake with light crunchy trail mix",
      prepTime: "2 min",
      shareOfCalories: 0.15,
      proteinRatio: 0.44,
      carbRatio: 0.26,
      fatRatio: 0.3,
    },
    {
      slot: "Dinner",
      name: "Moong Dal & Cottage Cheese Sauté",
      description: "Yellow lentil protein bowl with sautéed cottage cheese & veggies",
      prepTime: "18 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.3,
      carbRatio: 0.46,
      fatRatio: 0.24,
    },
  ],
  vegan: [
    {
      slot: "Breakfast",
      name: "Tofu Bhurji & Multigrain Toast",
      description: "Crumbled firm tofu with turmeric, spinach & sourdough",
      prepTime: "10 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.28,
      carbRatio: 0.48,
      fatRatio: 0.24,
    },
    {
      slot: "Lunch",
      name: "Tempeh, Edamame & Quinoa Harvest Bowl",
      description: "Soy-glazed tempeh, steamed edamame, quinoa & tahini",
      prepTime: "15 min",
      shareOfCalories: 0.35,
      proteinRatio: 0.32,
      carbRatio: 0.44,
      fatRatio: 0.24,
    },
    {
      slot: "Snack",
      name: "Pea-Protein Smoothie & Pumpkin Seeds",
      description: "Plant protein blended with berries & pepitas",
      prepTime: "3 min",
      shareOfCalories: 0.15,
      proteinRatio: 0.42,
      carbRatio: 0.3,
      fatRatio: 0.28,
    },
    {
      slot: "Dinner",
      name: "Red Lentil & Seitan Stir-Fry",
      description: "High-protein seitan, lentil pasta or rice & wok vegetables",
      prepTime: "16 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.32,
      carbRatio: 0.46,
      fatRatio: 0.22,
    },
  ],
  keto: [
    {
      slot: "Breakfast",
      name: "Avocado, Pasture Eggs & Cheese Omelette",
      description: "3-egg omelette, avocado slices & sautéed spinach in butter",
      prepTime: "8 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.26,
      carbRatio: 0.08,
      fatRatio: 0.66,
    },
    {
      slot: "Lunch",
      name: "Herb Chicken Thighs & Cauliflower Mash",
      description: "Pan-roasted thighs with garlic butter greens & macadamia",
      prepTime: "16 min",
      shareOfCalories: 0.35,
      proteinRatio: 0.3,
      carbRatio: 0.08,
      fatRatio: 0.62,
    },
    {
      slot: "Snack",
      name: "Low-Carb Protein Shake & Pecans",
      description: "Isolate shake with unsweetened almond milk & pecans",
      prepTime: "2 min",
      shareOfCalories: 0.15,
      proteinRatio: 0.36,
      carbRatio: 0.07,
      fatRatio: 0.57,
    },
    {
      slot: "Dinner",
      name: "Garlic Butter Salmon & Asparagus",
      description: "Pan-seared salmon, roasted asparagus & olive-herb drizzle",
      prepTime: "15 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.28,
      carbRatio: 0.07,
      fatRatio: 0.65,
    },
  ],
};

/**
 * Generates 4 curated meals scaled to the user's calibrated daily calories,
 * dietary preference, and current remaining calorie budget for today.
 */
export function curateDailyMeals(
  profile: UserProfile,
  stats: BiometricStats,
  consumedKcal: number
): CuratedMeal[] {
  const templates = MEAL_LIBRARY[profile.dietaryPreference] || MEAL_LIBRARY.non_veg;
  const remainingKcal = Math.max(0, stats.targetCalories - consumedKcal);

  return templates.map((tpl, idx) => {
    const kcal = Math.round(stats.targetCalories * tpl.shareOfCalories);
    // Bias protein gently toward user's total daily protein target
    const targetShareProtein = Math.round(
      stats.macros.proteinGrams * tpl.shareOfCalories
    );
    const ratioProtein = Math.round((kcal * tpl.proteinRatio) / 4);
    const protein = Math.round((targetShareProtein + ratioProtein) / 2);
    const fats = Math.round((kcal * tpl.fatRatio) / 9);
    const carbs = Math.max(
      2,
      Math.round((kcal - protein * 4 - fats * 9) / 4)
    );

    return {
      id: `curated-${profile.dietaryPreference}-${idx}`,
      slot: tpl.slot,
      name: tpl.name,
      description: tpl.description,
      prepTime: tpl.prepTime,
      kcal,
      protein,
      carbs,
      fats,
      fitsRemainingBudget: remainingKcal >= kcal * 0.8,
    };
  });
}
