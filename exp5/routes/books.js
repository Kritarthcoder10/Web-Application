// REST routes for /api/books — full CRUD
// Express 5 forwards errors from async handlers to the error middleware automatically.
import { Router } from 'express';
import mongoose from 'mongoose';
import Book, { CATEGORIES } from '../models/Book.js';

const router = Router();

// Only these keys are accepted from the client (no mass-assignment of _id, timestamps…)
const FIELDS = ['title', 'author', 'isbn', 'category', 'year', 'copies', 'shelf'];
// Empty strings from the form mean "not given" (except shelf, where "" is a valid value)
const pick = (body = {}) =>
  Object.fromEntries(
    FIELDS.filter((k) => body[k] !== undefined && (body[k] !== '' || k === 'shelf')).map((k) => [k, body[k]])
  );

// Whitelisted sort options — raw user input never goes to .sort()
// _id is added as a tie-breaker so pages never repeat or skip a book
const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  title: { title: 1, _id: 1 },
  author: { author: 1, _id: 1 },
  year: { year: -1, _id: -1 },
};
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function checkId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid book id' });
  }
  next();
}

// GET /api/books?search=&category=&sort=&page=&limit=
router.get('/', async (req, res) => {
  const { search = '', category = '', sort = 'newest' } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 6));

  const filter = {};
  if (search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: rx }, { author: rx }, { isbn: rx }];
  }
  if (category) {
    if (!CATEGORIES.includes(category)) return res.status(400).json({ error: 'Unknown category' });
    filter.category = category;
  }

  const [data, total] = await Promise.all([
    Book.find(filter).sort(SORTS[sort] || SORTS.newest).skip((page - 1) * limit).limit(limit).lean(),
    Book.countDocuments(filter),
  ]);

  res.json({ data, meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});

// GET /api/books/summary — small numbers for the dashboard chips
router.get('/summary', async (_req, res) => {
  const [totals] = await Book.aggregate([{ $group: { _id: null, books: { $sum: 1 }, copies: { $sum: '$copies' } } }]);
  const categories = await Book.distinct('category');
  res.json({ books: totals?.books || 0, copies: totals?.copies || 0, categories: categories.length, allCategories: CATEGORIES });
});

// GET /api/books/:id
router.get('/:id', checkId, async (req, res) => {
  const book = await Book.findById(req.params.id).lean();
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json(book);
});

// POST /api/books — create
router.post('/', async (req, res) => {
  const book = await Book.create(pick(req.body));
  res.status(201).location(`/api/books/${book._id}`).json(book);
});

// PUT /api/books/:id — full update (all required fields must be sent)
router.put('/:id', checkId, async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  book.overwrite({ ...pick(req.body), createdAt: book.createdAt }); // replace every field, keep createdAt
  await book.save();                                                // runs schema validators
  res.json(book);
});

// PATCH /api/books/:id — partial update (e.g. only copies)
router.patch('/:id', checkId, async (req, res) => {
  const changes = pick(req.body);
  if (!Object.keys(changes).length) return res.status(400).json({ error: 'No valid fields to update' });
  const book = await Book.findByIdAndUpdate(req.params.id, changes, { new: true, runValidators: true });
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json(book);
});

// DELETE /api/books/:id
router.delete('/:id', checkId, async (req, res) => {
  const book = await Book.findByIdAndDelete(req.params.id);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.status(204).end();
});

export default router;
