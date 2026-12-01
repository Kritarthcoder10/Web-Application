// Mongoose model: Book
import mongoose from 'mongoose';

export const CATEGORIES = ['Programming', 'Mathematics', 'Electronics', 'Management', 'Fiction', 'Other'];
const thisYear = new Date().getFullYear();

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [150, 'Title can be at most 150 characters'],
    },
    author: {
      type: String,
      required: [true, 'Author is required'],
      trim: true,
      maxlength: [100, 'Author can be at most 100 characters'],
    },
    isbn: {
      type: String,
      trim: true,
      unique: true,
      sparse: true, // many books may have no ISBN, but filled ISBNs must be unique
      match: [/^(\d{10}|\d{13})$/, 'ISBN must be 10 or 13 digits'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: CATEGORIES, message: 'Category must be one of: ' + CATEGORIES.join(', ') },
    },
    year: {
      type: Number,
      min: [1900, 'Year must be 1900 or later'],
      max: [thisYear, `Year cannot be after ${thisYear}`],
      validate: { validator: Number.isInteger, message: 'Year must be a whole number' },
    },
    copies: {
      type: Number,
      default: 1,
      min: [0, 'Copies cannot be negative'],
      max: [500, 'Copies can be at most 500'],
      validate: { validator: Number.isInteger, message: 'Copies must be a whole number' },
    },
    shelf: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
      match: [/^$|^[A-Z]-\d{1,3}$/, 'Shelf must look like A-12'],
    },
  },
  { timestamps: true, versionKey: false }
);

// Empty ISBN from the form should be stored as "missing", not "" (keeps the unique index happy)
bookSchema.pre('validate', function () {
  if (this.isbn === '') this.isbn = undefined;
});

bookSchema.index({ title: 'text', author: 'text' });

export default mongoose.model('Book', bookSchema);
