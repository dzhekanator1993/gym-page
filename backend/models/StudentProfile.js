const mongoose = require('mongoose');

const NutritionSchema = new mongoose.Schema({
  sex: { type: String, enum: ['male', 'female'], default: 'male' },
  age: { type: Number, min: 14, max: 100 },
  height: { type: Number, min: 120, max: 230 },
  weight: { type: Number, min: 35, max: 250 },
  activity: { type: Number, enum: [1.2, 1.375, 1.55, 1.725, 1.9], default: 1.55 },
  goal: { type: String, enum: ['lose', 'maintain', 'gain'], default: 'maintain' },
}, { _id: false });

const StudentProfileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  tariff: { type: String, enum: ['Basic', 'VIP', 'Free'], default: 'Basic' },
  age: { type: Number, min: 14, max: 100 },
  birthYear: { type: Number, min: 1900, max: new Date().getFullYear() },
  trainerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  trainerName: { type: String, default: '' },
  nutrition: { type: NutritionSchema, default: () => ({}) },
}, { timestamps: true });

StudentProfileSchema.index({ trainerId: 1, user: 1 });

module.exports = mongoose.model('StudentProfile', StudentProfileSchema);
