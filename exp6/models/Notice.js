// Notice model — only admins can create or delete notices
import mongoose from 'mongoose';

const noticeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [4, 'Title must be at least 4 characters'],
      maxlength: [100, 'Title can be at most 100 characters'],
    },
    body: {
      type: String,
      required: [true, 'Notice text is required'],
      trim: true,
      minlength: [10, 'Notice text must be at least 10 characters'],
      maxlength: [600, 'Notice text can be at most 600 characters'],
    },
    tag: { type: String, enum: ['General', 'Exam', 'Event', 'Placement'], default: 'General' },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, versionKey: false }
);

// [Exp14 PERF 3] the notice list is always "newest first" → index instead of an in-memory sort
noticeSchema.index({ createdAt: -1 });

export default mongoose.model('Notice', noticeSchema);
