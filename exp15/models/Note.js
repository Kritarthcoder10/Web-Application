// Note model — every note belongs to one user; AI results are saved with the note
import mongoose from 'mongoose';

export const AI_MODES = ['summarize', 'quiz', 'flashcards', 'explain'];

const aiResultSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: AI_MODES, required: true },
    text: { type: String, required: true, maxlength: 8000 },
    provider: String,
    model: String,
    demo: Boolean,
  },
  { _id: true, timestamps: { createdAt: true, updatedAt: false } }
);

const noteSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: [3, 'Title must be at least 3 characters'], maxlength: [120, 'Title can be at most 120 characters'] },
    subject: { type: String, trim: true, default: 'General', maxlength: [40, 'Subject can be at most 40 characters'] },
    content: { type: String, required: [true, 'Write something in the note'], minlength: [10, 'Note must be at least 10 characters'], maxlength: [20000, 'Note can be at most 20 000 characters'] },
    tags: { type: [{ type: String, trim: true, lowercase: true, maxlength: 24 }], validate: { validator: (a) => a.length <= 8, message: 'At most 8 tags' }, default: [] },
    pinned: { type: Boolean, default: false },
    ai: { type: [aiResultSchema], default: [] },
  },
  { timestamps: true, versionKey: false }
);

// a user's notes list: pinned first, then most recently edited
noteSchema.index({ owner: 1, pinned: -1, updatedAt: -1 });

export default mongoose.model('Note', noteSchema);
