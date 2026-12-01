// Demo accounts + notes for the lab practical (turn off with SEED_DEMO=false).
// The same accounts are listed in README.md so the examiner can log in.
export const DEMO_ACCOUNTS = [
  { name: 'Admin Demo', email: 'admin@studyhub.test', password: 'Admin@2026', role: 'admin' },
  { name: 'Student Demo', email: 'student@studyhub.test', password: 'Student@2026', role: 'student' },
];

export const DEMO_NOTES = [
  {
    title: 'Deadlock in Operating Systems', subject: 'OS', tags: ['os', 'unit-3'], pinned: true,
    content: 'A Deadlock is a situation where a set of processes are blocked because each process holds a resource and waits for another resource held by some other process. Four Coffman conditions must hold together: Mutual Exclusion, Hold and Wait, No Preemption and Circular Wait. Deadlock can be handled by prevention, avoidance (for example the Banker\'s Algorithm), detection and recovery, or by ignoring it as most desktop systems do. Breaking any one of the four conditions prevents deadlock.',
  },
  {
    title: 'Normalization in DBMS', subject: 'DBMS', tags: ['dbms', 'exam'],
    content: 'Normalization organises tables to reduce redundancy and update anomalies. First Normal Form requires atomic values in every column. Second Normal Form removes partial dependency on part of a composite key. Third Normal Form removes transitive dependency between non-key attributes. Boyce Codd Normal Form is a stricter version where every determinant must be a candidate key. Too much normalization can slow down queries because of extra joins.',
  },
  {
    title: 'HTTP status codes', subject: 'Web', tags: ['web', 'rest'],
    content: 'HTTP status codes tell the client what happened. 200 OK means success and 201 Created is used after creating a resource. 204 No Content is used after a successful delete. 400 Bad Request means the input was invalid, 401 Unauthorized means login is required, and 403 Forbidden means the user is logged in but not allowed. 404 Not Found means the resource does not exist, 409 Conflict means a duplicate, and 500 Internal Server Error means the server failed.',
  },
];
