// Deterministic demo data: 60 students across 5 branches and 4 years
const FIRST = ['Aarav', 'Ananya', 'Rohan', 'Isha', 'Kabir', 'Meera', 'Arjun', 'Diya', 'Vivaan', 'Sana', 'Aditya', 'Priya', 'Yash', 'Nisha', 'Kunal', 'Riya', 'Harsh', 'Tanvi', 'Dev', 'Pooja'];
const LAST = ['Sharma', 'Verma', 'Gupta', 'Singh', 'Jain', 'Agarwal', 'Mehta', 'Rathore', 'Choudhary', 'Kumawat', 'Saini', 'Joshi'];
const CODE = { CSE: 'BCS', IT: 'BIT', ECE: 'BEC', ME: 'BME', CE: 'BCE' };
// weighted like a real college: more CSE students, fewer CE
const BR = ['CSE', 'CSE', 'CSE', 'IT', 'IT', 'ECE', 'ECE', 'ME', 'CE'];

// small seeded random generator so every machine gets the same data
function rng(seed) { return () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648); }

export function makeStudents(n = 60, seed = 42) {
  const r = rng(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const first = FIRST[i % FIRST.length];
    const last = LAST[Math.floor(r() * LAST.length)];
    const branch = BR[i % BR.length];
    const year = (i % 4) + 1;
    const batch = 26 - year; // 4th year → batch 22
    const rollNo = `${batch}${CODE[branch]}${String(1001 + i)}`;
    out.push({
      name: `${first} ${last}`,
      rollNo,
      email: `${first}.${last}.${i + 1}`.toLowerCase() + '@college.edu',
      branch,
      year,
      cgpa: Math.round((5.5 + r() * 4.4) * 100) / 100,
      attendance: Math.round(55 + r() * 45),
    });
  }
  return out;
}
