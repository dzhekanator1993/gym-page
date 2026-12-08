const mongoose = require('mongoose');

const SetResultSchema = new mongoose.Schema({
  targetReps: { type: Number, required: true, min: 1, max: 50 },
  targetWeight: { type: Number, required: true, min: 0 },
  actualReps: { type: Number, required: true, min: 0, max: 50 },
  weight: { type: Number, required: true, min: 0 },
  comment: { type: String, default: '', maxlength: 500 },
}, { _id: false });

const WorkoutHistorySchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  date: { type: Date, required: true, default: Date.now },
  plan: { type: mongoose.Schema.Types.ObjectId, ref: 'TrainingDiary' },
  trainingSession: { type: Number, min: 1, max: 7, default: 1 },
  calories: { type: Number, min: 0, default: 0 },
  kbju: {
    calories: { type: Number, min: 0, default: 0 },
    protein: { type: Number, min: 0, default: 0 },
    fat: { type: Number, min: 0, default: 0 },
    carbs: { type: Number, min: 0, default: 0 },
  },
  exercises: [{
    planExerciseId: { type: mongoose.Schema.Types.ObjectId },
    session: { type: Number, min: 0, max: 7, default: 0 },
    name: { type: String, required: true },
    weightMode: { type: String, enum: ['barbell', 'dumbbell', 'bodyweight', 'machine'], default: 'barbell' },
    reps: { type: Number, required: true, min: 0 },
    weight: { type: Number, required: true, min: 0 },
    sets: { type: [SetResultSchema], default: [] },
    comment: { type: String, default: '', maxlength: 500 },
    completed: { type: Boolean, default: true },
  }],
  progressNote: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('WorkoutHistory', WorkoutHistorySchema);
