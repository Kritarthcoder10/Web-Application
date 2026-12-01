// Student model + indexes (indexes are part of the optimization step — see OPTIMIZATION.md)
import mongoose from 'mongoose';

export const BRANCHES = ['CSE', 'IT', 'ECE', 'ME', 'CE'];

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: [3, 'Name must be at least 3 characters'], maxlength: [60, 'Name can be at most 60 characters'] },
    rollNo: {
      type: String, required: [true, 'Roll number is required'], trim: true, uppercase: true,
      match: [/^\d{2}[A-Z]{3,5}\d{3,4}$/, 'Roll number format: 23BCS1234'],
    },
    email: {
      type: String, required: [true, 'Email is required'], trim: true, lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter a valid email address'],
    },
    branch: { type: String, required: [true, 'Branch is required'], enum: { values: BRANCHES, message: 'Branch must be one of ' + BRANCHES.join(', ') } },
    year: { type: Number, required: [true, 'Year is required'], min: [1, 'Year must be 1–4'], max: [4, 'Year must be 1–4'], validate: { validator: Number.isInteger, message: 'Year must be a whole number' } },
    cgpa: { type: Number, required: [true, 'CGPA is required'], min: [0, 'CGPA must be 0–10'], max: [10, 'CGPA must be 0–10'] },
    attendance: { type: Number, default: 100, min: [0, 'Attendance must be 0–100'], max: [100, 'Attendance must be 0–100'] },
  },
  { timestamps: true, versionKey: false }
);

// ---- Indexes (optimization) ----
studentSchema.index({ rollNo: 1 }, { unique: true });          // fast lookup + no duplicate roll numbers
studentSchema.index({ email: 1 }, { unique: true });           // no duplicate emails
// _id is the tie-breaker used in routes/students.js, so it is part of the index → no in-memory SORT
studentSchema.index({ branch: 1, cgpa: -1, _id: 1 });          // "CSE students, top CGPA first"
studentSchema.index({ year: 1, branch: 1 });                   // filter by year (+ branch)
studentSchema.index({ attendance: 1, _id: 1 });                // defaulter list (< 75 %), lowest first

export default mongoose.model('Student', studentSchema);
