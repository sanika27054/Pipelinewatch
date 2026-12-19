const mongoose = require('mongoose');

const buildSchema = new mongoose.Schema(
  {
    pipeline: { type: mongoose.Schema.Types.ObjectId, ref: 'Pipeline', required: true },
    buildNumber: { type: Number, required: true },
    status: { type: String, enum: ['success', 'failed', 'running'], required: true },
    branch: { type: String, required: true, trim: true, maxlength: 100 },
    commit: { type: String, required: true, trim: true, minlength: 7, maxlength: 40 },
    durationSeconds: { type: Number, min: 0, default: 0 },
    startedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, versionKey: false }
);

buildSchema.index({ pipeline: 1, buildNumber: -1 }, { unique: true });
buildSchema.index({ pipeline: 1, createdAt: -1 });

module.exports = mongoose.model('Build', buildSchema);
