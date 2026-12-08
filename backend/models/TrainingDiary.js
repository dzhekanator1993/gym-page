const mongoose = require('mongoose');

const ExerciseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  muscleGroup: { type: String, required: true },
  sets: { type: Number, required: true, min: 1, max: 10 },
  reps: { type: Number, required: true, min: 1, max: 50 },
  weight: { type: Number, required: true, min: 0 },
  weightMode: { type: String, enum: ['barbell', 'dumbbell', 'bodyweight', 'machine'], default: 'barbell' },
  session: { type: Number, min: 0, max: 7, default: 0 },
}, { _id: true });

const TrainingDiarySchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  weekStart: { type: Date, required: true },
  title: { type: String, default: 'Full-body тиждень' },
  programType: { type: String, enum: ['full_body_3', 'custom'], default: 'full_body_3' },
  daysPerWeek: { type: Number, min: 1, max: 7, default: 3 },
  trainingDays: {
    type: [{ type: Number, min: 1, max: 7 }],
    default: [1, 3, 5],
    validate: {
      validator: (days) => days.length >= 1 && new Set(days).size === days.length,
      message: 'Оберіть унікальні дні тренувань',
    },
  },
  exercises: [ExerciseSchema],
  status: { type: String, enum: ['draft', 'active', 'completed'], default: 'active' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true, collection: 'trainingplans' });

TrainingDiarySchema.index({ student: 1, weekStart: -1 });

module.exports = mongoose.model('TrainingDiary', TrainingDiarySchema);
