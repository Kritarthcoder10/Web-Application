// OpenAPI 3.0.3 document for the PlacementHub API.
// Served as JSON at /api/openapi.json and rendered by Swagger UI at /api-docs.

const errorExample = (msg, details) => ({ error: msg, ...(details ? { details } : {}) });
const jobExample = {
  _id: '6b0f1c2ad1e4a9b3c7d8e901',
  company: 'Razorpay',
  role: 'SDE Intern',
  type: 'Internship',
  location: 'Bengaluru',
  ctcLpa: 12,
  minCgpa: 7.5,
  skills: ['JavaScript', 'Node.js', 'DSA'],
  deadline: '2026-12-20T00:00:00.000Z',
  status: 'open',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};
const jobInputExample = {
  company: 'Google',
  role: 'STEP Intern',
  type: 'Internship',
  location: 'Hyderabad',
  ctcLpa: 18,
  minCgpa: 8,
  skills: ['DSA', 'C++'],
  deadline: '2026-12-31',
};

const ref = (name) => ({ $ref: `#/components/${name}` });
const json = (schema, example) => ({ 'application/json': { schema, ...(example ? { example } : {}) } });

export default {
  openapi: '3.0.3',
  info: {
    title: 'PlacementHub API',
    version: '1.0.0',
    description:
      'REST API for campus placement and internship openings.\n\n' +
      '**Experiment 7 — Web Development using AI Lab**  \nDeveloped by **Kritarth Sharma**, B.Tech CSE, JECRC University.\n\n' +
      'All responses are JSON. Errors use the shape `{ "error": "...", "details": { field: message } }`.',
    contact: { name: 'Kritarth Sharma' },
  },
  servers: [{ url: 'http://localhost:4007', description: 'Local development server' }],
  tags: [
    { name: 'Health', description: 'Service status' },
    { name: 'Jobs', description: 'Create, read, update and delete job openings' },
  ],
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Check that the API and database are up',
        operationId: 'getHealth',
        responses: {
          200: { description: 'API is running', content: json({ type: 'object', properties: { status: { type: 'string' }, experiment: { type: 'integer' }, db: { type: 'string' } } }, { status: 'ok', experiment: 7, db: 'connected' }) },
        },
      },
    },
    '/api/jobs': {
      get: {
        tags: ['Jobs'],
        summary: 'List jobs (filter, search, sort, paginate)',
        operationId: 'listJobs',
        parameters: [
          { name: 'search', in: 'query', description: 'Matches company, role or a skill (case-insensitive)', schema: { type: 'string' }, example: 'java' },
          { name: 'type', in: 'query', schema: { type: 'string', enum: ['Internship', 'Full-time'] } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['open', 'closed'] } },
          { name: 'minCtc', in: 'query', description: 'Minimum CTC in LPA', schema: { type: 'number', minimum: 0 }, example: 5 },
          { name: 'cgpa', in: 'query', description: 'Only jobs whose minimum CGPA is ≤ this value (eligibility check)', schema: { type: 'number', minimum: 0, maximum: 10 }, example: 8.98 },
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['deadline', '-ctc', 'company', 'newest'], default: 'deadline' } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 } },
        ],
        responses: {
          200: { description: 'A page of jobs', content: json(ref('schemas/JobList'), { data: [jobExample], meta: { page: 1, limit: 10, total: 1, pages: 1 } }) },
          400: ref('responses/BadQuery'),
        },
      },
      post: {
        tags: ['Jobs'],
        summary: 'Create a job',
        operationId: 'createJob',
        requestBody: { required: true, content: json(ref('schemas/JobInput'), jobInputExample) },
        responses: {
          201: {
            description: 'Job created',
            headers: { Location: { description: 'URL of the new job', schema: { type: 'string' }, example: '/api/jobs/6b0f1c2ad1e4a9b3c7d8e901' } },
            content: json(ref('schemas/Job'), jobExample),
          },
          400: ref('responses/ValidationError'),
          409: ref('responses/Conflict'),
        },
      },
    },
    '/api/jobs/{id}': {
      parameters: [{ name: 'id', in: 'path', required: true, description: 'MongoDB ObjectId of the job', schema: { type: 'string', pattern: '^[a-f0-9]{24}$' }, example: '6b0f1c2ad1e4a9b3c7d8e901' }],
      get: {
        tags: ['Jobs'],
        summary: 'Get one job',
        operationId: 'getJob',
        responses: { 200: { description: 'The job', content: json(ref('schemas/Job'), jobExample) }, 400: ref('responses/BadId'), 404: ref('responses/NotFound') },
      },
      put: {
        tags: ['Jobs'],
        summary: 'Replace a job (all required fields must be sent)',
        operationId: 'replaceJob',
        requestBody: { required: true, content: json(ref('schemas/JobInput'), { ...jobInputExample, status: 'open' }) },
        responses: { 200: { description: 'Updated job', content: json(ref('schemas/Job')) }, 400: ref('responses/ValidationError'), 404: ref('responses/NotFound'), 409: ref('responses/Conflict') },
      },
      patch: {
        tags: ['Jobs'],
        summary: 'Update some fields of a job',
        operationId: 'updateJob',
        requestBody: { required: true, content: json(ref('schemas/JobPatch'), { status: 'closed' }) },
        responses: { 200: { description: 'Updated job', content: json(ref('schemas/Job')) }, 400: ref('responses/ValidationError'), 404: ref('responses/NotFound') },
      },
      delete: {
        tags: ['Jobs'],
        summary: 'Delete a job',
        operationId: 'deleteJob',
        responses: { 204: { description: 'Deleted — no content' }, 400: ref('responses/BadId'), 404: ref('responses/NotFound') },
      },
    },
  },
  components: {
    schemas: {
      JobInput: {
        type: 'object',
        required: ['company', 'role', 'type', 'location', 'ctcLpa', 'deadline'],
        properties: {
          company: { type: 'string', minLength: 2, maxLength: 80 },
          role: { type: 'string', minLength: 2, maxLength: 80 },
          type: { type: 'string', enum: ['Internship', 'Full-time'] },
          location: { type: 'string', maxLength: 60 },
          ctcLpa: { type: 'number', minimum: 0, maximum: 100, description: 'CTC (or stipend equivalent) in lakh per annum' },
          minCgpa: { type: 'number', minimum: 0, maximum: 10, default: 0 },
          skills: { type: 'array', maxItems: 10, items: { type: 'string', maxLength: 30 } },
          deadline: { type: 'string', format: 'date', description: 'Last date to apply' },
          status: { type: 'string', enum: ['open', 'closed'], default: 'open' },
        },
      },
      JobPatch: {
        type: 'object',
        description: 'Any subset of JobInput fields',
        properties: {
          company: { type: 'string' }, role: { type: 'string' }, type: { type: 'string', enum: ['Internship', 'Full-time'] }, location: { type: 'string' },
          ctcLpa: { type: 'number' }, minCgpa: { type: 'number' }, skills: { type: 'array', items: { type: 'string' } }, deadline: { type: 'string', format: 'date' },
          status: { type: 'string', enum: ['open', 'closed'] },
        },
      },
      Job: {
        allOf: [
          { $ref: '#/components/schemas/JobInput' },
          { type: 'object', properties: { _id: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' } } },
        ],
      },
      JobList: {
        type: 'object',
        properties: {
          data: { type: 'array', items: { $ref: '#/components/schemas/Job' } },
          meta: { type: 'object', properties: { page: { type: 'integer' }, limit: { type: 'integer' }, total: { type: 'integer' }, pages: { type: 'integer' } } },
        },
      },
      Error: {
        type: 'object',
        properties: { error: { type: 'string' }, details: { type: 'object', additionalProperties: { type: 'string' } } },
      },
    },
    responses: {
      ValidationError: { description: 'Body failed validation', content: json(ref('schemas/Error'), errorExample('Validation failed', { ctcLpa: 'CTC is required', type: 'Type must be Internship or Full-time' })) },
      BadQuery: { description: 'Invalid query parameter', content: json(ref('schemas/Error'), errorExample('Invalid query parameters', { cgpa: 'cgpa must be between 0 and 10' })) },
      BadId: { description: 'Malformed id', content: json(ref('schemas/Error'), errorExample('Invalid job id')) },
      NotFound: { description: 'No job with this id', content: json(ref('schemas/Error'), errorExample('Job not found')) },
      Conflict: { description: 'Same company + role already exists', content: json(ref('schemas/Error'), errorExample('This company has already posted this role', { role: 'Duplicate company + role' })) },
    },
  },
};
