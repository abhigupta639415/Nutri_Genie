// One sample day per diet for the home page.
// Dishes and nutrition values are copied from backend/utils/indianFoodData.js (one standard portion each).
export const sampleDays = {
  vegetarian: {
    label: 'Vegetarian',
    meals: [
      { slot: 'breakfast', name: 'Besan Chilla with Grated Paneer & Green Chutney', calories: 270, protein: 14 },
      { slot: 'lunch', name: 'Palak Paneer, 2 Phulkas & Mixed Dal', calories: 470, protein: 21 },
      { slot: 'snacks', name: 'Masala Buttermilk (Chaas) with Roasted Jeera', calories: 75, protein: 4 },
      { slot: 'dinner', name: 'Chana Dal, 2 Rotis & Cabbage Poriyal', calories: 370, protein: 14 },
    ],
  },
  vegan: {
    label: 'Vegan',
    meals: [
      { slot: 'breakfast', name: 'Idli (3) with South Indian Sambar', calories: 220, protein: 8 },
      { slot: 'lunch', name: 'Palak Tofu with 2 Jowar Rotis & Carrot Salad', calories: 430, protein: 21 },
      { slot: 'snacks', name: 'Roasted Kala Chana', calories: 140, protein: 9 },
      { slot: 'dinner', name: 'Toor Dal Tadka with 2 Phulkas & Gobi Masala', calories: 360, protein: 13 },
    ],
  },
  non_vegetarian: {
    label: 'Non-veg',
    meals: [
      { slot: 'breakfast', name: 'Egg Paratha with Fresh Curd & Pickle', calories: 390, protein: 19 },
      { slot: 'lunch', name: 'Chicken Biryani (Dum Style) with Mint Onion Raita', calories: 580, protein: 32 },
      { slot: 'snacks', name: 'Roasted Kala Chana with Lemon Juice', calories: 140, protein: 8 },
      { slot: 'dinner', name: 'Kerala Fish Moilee with 2 Soft Appams', calories: 390, protein: 28 },
    ],
  },
  diabetic_friendly: {
    label: 'Diabetic-friendly',
    meals: [
      { slot: 'breakfast', name: 'Besan Methi Cheela with Fresh Curd', calories: 250, protein: 13 },
      { slot: 'lunch', name: 'Rajma Masala with 2 Jowar Rotis & Cucumber Salad', calories: 430, protein: 18 },
      { slot: 'snacks', name: 'Sprouted Moong & Boiled Kala Chana Chaat', calories: 120, protein: 8 },
      { slot: 'dinner', name: 'Stir-Fried Methi Mushroom with 2 Jowar Rotis', calories: 310, protein: 11 },
    ],
  },
};

export const slotLabels = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  snacks: 'Snack',
  dinner: 'Dinner',
};
