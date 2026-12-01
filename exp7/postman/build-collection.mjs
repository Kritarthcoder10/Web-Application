// Generates the Postman v2.1 collection + environment for Exp 7.
// Run:  node postman/build-collection.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));

// helper: one request item with its test script
function item(name, method, urlPath, { body, query = [], tests = [], prerequest = [], description = '' } = {}) {
  const raw = `{{baseUrl}}${urlPath}${query.length ? '?' + query.map(([k, v]) => `${k}=${v}`).join('&') : ''}`;
  const req = {
    method,
    header: body ? [{ key: 'Content-Type', value: 'application/json' }] : [],
    url: {
      raw,
      host: ['{{baseUrl}}'],
      path: urlPath.split('/').filter(Boolean),
      ...(query.length ? { query: query.map(([key, value]) => ({ key, value })) } : {}),
    },
    description,
  };
  if (body) req.body = { mode: 'raw', raw: JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } };
  const event = [];
  if (prerequest.length) event.push({ listen: 'prerequest', script: { type: 'text/javascript', exec: prerequest } });
  if (tests.length) event.push({ listen: 'test', script: { type: 'text/javascript', exec: tests } });
  return { name, event, request: req, response: [] };
}

const status = (code) => `pm.test("Status is ${code}", () => pm.response.to.have.status(${code}));`;
const fast = 'pm.test("Response time < 800 ms", () => pm.expect(pm.response.responseTime).to.be.below(800));';
const isJson = 'pm.test("Response is JSON", () => pm.response.to.be.json);';

const newJob = {
  company: 'Postman Labs {{runId}}',
  role: 'API Testing Intern',
  type: 'Internship',
  location: 'Bengaluru',
  ctcLpa: 9,
  minCgpa: 7,
  skills: ['REST', 'JavaScript'],
  deadline: '2026-12-31',
};

const collection = {
  info: {
    _postman_id: 'b6f3e7a2-7c55-4a4e-9a63-placementhub7',
    name: 'PlacementHub API — Exp 7 (Kritarth Sharma)',
    description:
      'Postman tests for the PlacementHub REST API (Web Development using AI Lab, Experiment 7).\n' +
      'Developed by Kritarth Sharma, B.Tech CSE, JECRC University.\n\n' +
      'Run the folders top to bottom: the "Create" request stores {{jobId}} for the later requests.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  variable: [{ key: 'runId', value: '' }],
  item: [
    {
      name: '1. Health',
      item: [
        item('Health check', 'GET', '/api/health', {
          // a fresh runId per run keeps the test company name unique, so the collection can be re-run
          prerequest: ['pm.collectionVariables.set("runId", Date.now());'],
          tests: [status(200), fast, 'pm.test("DB is connected", () => pm.expect(pm.response.json().db).to.eql("connected"));'],
        }),
      ],
    },
    {
      name: '2. CRUD happy path',
      item: [
        item('List jobs', 'GET', '/api/jobs', {
          query: [['limit', '5']],
          tests: [status(200), isJson, fast,
            'const b = pm.response.json();',
            'pm.test("Has data array and meta", () => { pm.expect(b.data).to.be.an("array"); pm.expect(b.meta).to.include.keys("page","limit","total","pages"); });',
            'pm.test("Respects limit=5", () => pm.expect(b.data.length).to.be.at.most(5));'],
        }),
        item('Create job', 'POST', '/api/jobs', {
          body: newJob,
          tests: [status(201), fast,
            'const b = pm.response.json();',
            'pm.test("Location header points to the new job", () => pm.expect(pm.response.headers.get("Location")).to.eql("/api/jobs/" + b._id));',
            'pm.test("Default status is open", () => pm.expect(b.status).to.eql("open"));',
            'pm.environment.set("jobId", b._id);'],
        }),
        item('Get job by id', 'GET', '/api/jobs/{{jobId}}', {
          tests: [status(200), 'pm.test("Returns the created job", () => pm.expect(pm.response.json()._id).to.eql(pm.environment.get("jobId")));'],
        }),
        item('Replace job (PUT)', 'PUT', '/api/jobs/{{jobId}}', {
          body: { ...newJob, role: 'API Testing Intern', ctcLpa: 10, skills: ['REST', 'Postman', 'Node.js'] },
          tests: [status(200), 'const b = pm.response.json();', 'pm.test("CTC updated to 10", () => pm.expect(b.ctcLpa).to.eql(10));', 'pm.test("Skills replaced", () => pm.expect(b.skills).to.have.lengthOf(3));'],
        }),
        item('Close job (PATCH)', 'PATCH', '/api/jobs/{{jobId}}', {
          body: { status: 'closed' },
          tests: [status(200), 'pm.test("Status is closed", () => pm.expect(pm.response.json().status).to.eql("closed"));', 'pm.test("Other fields unchanged", () => pm.expect(pm.response.json().ctcLpa).to.eql(10));'],
        }),
      ],
    },
    {
      name: '3. Filters & search',
      item: [
        item('Eligible jobs for CGPA 7', 'GET', '/api/jobs', {
          query: [['cgpa', '7'], ['sort', '-ctc']],
          tests: [status(200), 'const d = pm.response.json().data;',
            'pm.test("Every job needs CGPA ≤ 7", () => d.forEach(j => pm.expect(j.minCgpa).to.be.at.most(7)));',
            'pm.test("Sorted by CTC (high → low)", () => { for (let i = 1; i < d.length; i++) pm.expect(d[i-1].ctcLpa).to.be.at.least(d[i].ctcLpa); });'],
        }),
        item('Internships only', 'GET', '/api/jobs', {
          query: [['type', 'Internship']],
          tests: [status(200), 'pm.test("All are internships", () => pm.response.json().data.forEach(j => pm.expect(j.type).to.eql("Internship")));'],
        }),
        item('Search by skill "java"', 'GET', '/api/jobs', {
          query: [['search', 'java']],
          tests: [status(200), 'pm.test("Each result mentions java", () => pm.response.json().data.forEach(j => pm.expect((j.company + j.role + j.skills.join(" ")).toLowerCase()).to.include("java")));'],
        }),
      ],
    },
    {
      name: '4. Error cases',
      item: [
        item('Create — missing fields → 400', 'POST', '/api/jobs', {
          body: { company: 'X', type: 'Part-time' },
          tests: [status(400), 'const d = pm.response.json().details;', 'pm.test("Field errors returned", () => pm.expect(d).to.include.keys("company","role","type","ctcLpa","deadline"));'],
        }),
        item('Create — duplicate company + role → 409', 'POST', '/api/jobs', {
          body: { ...newJob, role: 'API Testing Intern' },
          tests: [status(409), 'pm.test("Conflict message", () => pm.expect(pm.response.json().error).to.match(/already posted/));'],
        }),
        item('Bad query value → 400', 'GET', '/api/jobs', {
          query: [['cgpa', '15'], ['sort', 'price']],
          tests: [status(400), 'pm.test("Explains both bad params", () => pm.expect(pm.response.json().details).to.include.keys("cgpa","sort"));'],
        }),
        item('Malformed id → 400', 'GET', '/api/jobs/not-a-valid-id', { tests: [status(400)] }),
        item('Unknown id → 404', 'GET', '/api/jobs/64b7f0000000000000000000', { tests: [status(404)] }),
      ],
    },
    {
      name: '5. Cleanup',
      item: [
        item('Delete job', 'DELETE', '/api/jobs/{{jobId}}', { tests: [status(204), 'pm.test("Empty body", () => pm.expect(pm.response.text()).to.eql(""));'] }),
        item('Deleted job is gone → 404', 'GET', '/api/jobs/{{jobId}}', { tests: [status(404)] }),
      ],
    },
  ],
};

const environment = {
  id: 'd1c6a7c0-placementhub-local',
  name: 'PlacementHub — Local',
  values: [
    { key: 'baseUrl', value: 'http://localhost:4007', type: 'default', enabled: true },
    { key: 'jobId', value: '', type: 'default', enabled: true },
  ],
  _postman_variable_scope: 'environment',
};

fs.writeFileSync(path.join(dir, 'PlacementHub.postman_collection.json'), JSON.stringify(collection, null, 2));
fs.writeFileSync(path.join(dir, 'PlacementHub.postman_environment.json'), JSON.stringify(environment, null, 2));
console.log('Wrote PlacementHub.postman_collection.json and PlacementHub.postman_environment.json');
