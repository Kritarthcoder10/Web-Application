// Mongoose model: Job (a placement / internship opening)
import mongoose from 'mongoose';

export const JOB_TYPES = ['Internship', 'Full-time'];
export const JOB_STATUS = ['open', 'closed'];

const jobSchema = new mongoose.Schema(
  {
    company: { type: String, required: [true, 'Company is required'], trim: true, minlength: [2, 'Company must be at least 2 characters'], maxlength: [80, 'Company can be at most 80 characters'] },
    role: { type: String, required: [true, 'Role is required'], trim: true, minlength: [2, 'Role must be at least 2 characters'], maxlength: [80, 'Role can be at most 80 characters'] },
    type: { type: String, required: [true, 'Type is required'], enum: { values: JOB_TYPES, message: 'Type must be Internship or Full-time' } },
    location: { type: String, required: [true, 'Location is required'], trim: true, maxlength: [60, 'Location can be at most 60 characters'] },
    ctcLpa: { type: Number, required: [true, 'CTC is required'], min: [0, 'CTC cannot be negative'], max: [100, 'CTC looks too high (max 100 LPA)'] },
    minCgpa: { type: Number, default: 0, min: [0, 'Min CGPA must be 0–10'], max: [10, 'Min CGPA must be 0–10'] },
    skills: {
      type: [{ type: String, trim: true, maxlength: 30 }],
      default: [],
      validate: { validator: (a) => a.length <= 10, message: 'At most 10 skills' },
    },
    deadline: { type: Date, required: [true, 'Deadline is required'] },
    status: { type: String, enum: { values: JOB_STATUS, message: 'Status must be open or closed' }, default: 'open' },
  },
  { timestamps: true, versionKey: false }
);

// The same company cannot post the same role twice
jobSchema.index({ company: 1, role: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export default mongoose.model('Job', jobSchema);
