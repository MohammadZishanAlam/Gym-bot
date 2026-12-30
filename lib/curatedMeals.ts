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
  fiber: number;
  fitsRemainingBudget: boolean;
}

interface MealTemplate {
  slot: CuratedMeal["slot"];
  name: string;
  description: string;
  prepTime: string;
  shareOfCalories: number;
  proteinRatio: number;
  fatRatio: number;
  fiberBase: number;
}

const MEAL_LIBRARY: Record<DietaryPreference, MealTemplate[]> = {
  non_veg: [
    {
      slot: "Breakfast",
      name: "Egg Bhurji + 2 Whole Wheat Rotis",
      description: "Spiced 2-egg bhurji paired with multigrain chapatis & chai",
      prepTime: "10 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.3,
      fatRatio: 0.26,
      fiberBase: 6.5,
    },
    {
      slot: "Lunch",
      name: "Home Chicken Curry, Steamed Rice & Kachumber",
      description: "Lean chicken thigh/breast gravy, measured rice & salad",
      prepTime: "18 min",
      shareOfCalories: 0.35,
      proteinRatio: 0.34,
      fatRatio: 0.22,
      fiberBase: 5.5,
    },
    {
      slot: "Snack",
      name: "Spiced Chaas + Roasted Chana / Whey",
      description: "Cooling buttermilk or protein whip with handful of chana",
      prepTime: "3 min",
      shareOfCalories: 0.15,
      proteinRatio: 0.42,
      fatRatio: 0.24,
      fiberBase: 4.0,
    },
    {
      slot: "Dinner",
      name: "Tandoori Chicken + Dal & Sauteed Greens",
      description: "Charred skinless chicken breast, light dal katori & veggies",
      prepTime: "16 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.36,
      fatRatio: 0.24,
      fiberBase: 6.0,
    },
  ],
  vegetarian: [
    {
      slot: "Breakfast",
      name: "2 Besan Chillas + Fresh Dahi",
      description: "High-protein gram flour chillas stuffed with paneer/onions",
      prepTime: "10 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.28,
      fatRatio: 0.24,
      fiberBase: 7.0,
    },
    {
      slot: "Lunch",
      name: "2 Rotis + Dal Tadka + Palak Paneer",
      description: "Classic balanced North Indian thali portioned for macros",
      prepTime: "18 min",
      shareOfCalories: 0.35,
      proteinRatio: 0.3,
      fatRatio: 0.25,
      fiberBase: 9.5,
    },
    {
      slot: "Snack",
      name: "Moong Sprouts Chaat + Roasted Makhana",
      description: "Lemon-chili sprouted green gram with light dairy/whey",
      prepTime: "5 min",
      shareOfCalories: 0.15,
      proteinRatio: 0.38,
      fatRatio: 0.2,
      fiberBase: 5.2,
    },
    {
      slot: "Dinner",
      name: "Paneer Bhurji + Sauteed Soya / Roti",
      description: "Light home-style paneer bhurji & high-fiber vegetable bowl",
      prepTime: "15 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.32,
      fatRatio: 0.26,
      fiberBase: 6.0,
    },
  ],
  vegan: [
    {
      slot: "Breakfast",
      name: "Vegetable Poha + Roasted Peanuts & Sprouts",
      description: "Iron-rich poha topped with sprouted moong & lemon juice",
      prepTime: "10 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.25,
      fatRatio: 0.24,
      fiberBase: 6.8,
    },
    {
      slot: "Lunch",
      name: "Rajma Chawal + Cucumber Mint Salad",
      description: "Red kidney bean curry & steamed rice balanced for amino profile",
      prepTime: "18 min",
      shareOfCalories: 0.35,
      proteinRatio: 0.28,
      fatRatio: 0.2,
      fiberBase: 10.2,
    },
    {
      slot: "Snack",
      name: "Plant Protein Smoothie + Pumpkin Seeds",
      description: "Pea-brown rice isolate blended with berries & pepitas",
      prepTime: "3 min",
      shareOfCalories: 0.15,
      proteinRatio: 0.44,
      fatRatio: 0.26,
      fiberBase: 4.5,
    },
    {
      slot: "Dinner",
      name: "Soya Chunks Matar Curry + 2 Phulkas",
      description: "Boiled soya chunks simmered in tomato-spice gravy + phulka",
      prepTime: "16 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.34,
      fatRatio: 0.2,
      fiberBase: 8.5,
    },
  ],
  keto: [
    {
      slot: "Breakfast",
      name: "3-Egg Masala Omelette with Spinach & Cheese",
      description: "Whole eggs cooked in ghee with palak & shredded paneer",
      prepTime: "8 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.28,
      fatRatio: 0.65,
      fiberBase: 2.5,
    },
    {
      slot: "Lunch",
      name: "Tandoori Chicken / Paneer Tikka & Avocado Salad",
      description: "Grilled protein with olive-lemon greens & cucumber",
      prepTime: "15 min",
      shareOfCalories: 0.35,
      proteinRatio: 0.32,
      fatRatio: 0.61,
      fiberBase: 5.5,
    },
    {
      slot: "Snack",
      name: "Roasted Almonds & Spiced Chaas",
      description: "Handful of soaked almonds + light salted buttermilk",
      prepTime: "2 min",
      shareOfCalories: 0.15,
      proteinRatio: 0.3,
      fatRatio: 0.62,
      fiberBase: 3.2,
    },
    {
      slot: "Dinner",
      name: "Palak Paneer / Butter Chicken & Cauliflower Rice",
      description: "Rich low-carb curry served over grated gobhi rice",
      prepTime: "16 min",
      shareOfCalories: 0.25,
      proteinRatio: 0.3,
      fatRatio: 0.63,
      fiberBase: 4.8,
    },
  ],
};

/**
 * Generates 4 curated Indian meals scaled to the user's calibrated daily calories,
 * dietary preference, and current remaining calorie budget for today.
 */
export function curateDailyMeals(
  profile: UserProfile,
  stats: BiometricStats,
  consumedKcal: number
): CuratedMeal[] {
  const templates =
    MEAL_LIBRARY[profile.dietaryPreference] || MEAL_LIBRARY.non_veg;
  const remainingKcal = Math.max(0, stats.targetCalories - consumedKcal);

  return templates.map((tpl, idx) => {
    const kcal = Math.round(stats.targetCalories * tpl.shareOfCalories);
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
      fiber: tpl.fiberBase,
      fitsRemainingBudget: remainingKcal >= kcal * 0.8,
    };
  });
}
