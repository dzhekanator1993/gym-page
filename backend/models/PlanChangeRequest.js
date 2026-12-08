const mongoose = require('mongoose');

const PlanChangeRequestSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, trim: true, minlength: 3, maxlength: 2000 },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  trainerResponse: { type: String, trim: true, maxlength: 2000, default: '' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },
}, { timestamps: true, collection: 'planrequests' });

PlanChangeRequestSchema.index({ student: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('PlanChangeRequest', PlanChangeRequestSchema);
