const crypto = require('crypto');
const mongoose = require('mongoose');

const pipelineSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    repoUrl: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, maxlength: 280, default: '' },
    webhookSecret: {
      type: String,
      select: false,
      default: () => crypto.randomBytes(24).toString('hex'),
    },
    buildCounter: { type: Number, default: 0, select: false },
  },
  { timestamps: true, versionKey: false }
);

pipelineSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

module.exports = mongoose.model('Pipeline', pipelineSchema);
