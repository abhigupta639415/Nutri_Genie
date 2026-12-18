const mongoose = require('mongoose');

const mealImageSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  url: {
    type: String,
    required: true,
  },
  candidates: {
    type: [String],
    default: [],
  },
  alt: {
    type: String,
    default: '',
  },
  source: {
    type: String,
    default: 'pexels',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('MealImage', mealImageSchema);
