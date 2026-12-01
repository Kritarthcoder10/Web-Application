// Knowledge base for the JECRC University helpdesk chatbot (UNOFFICIAL student lab project).
// Every fact below was taken from the official website jecrcuniversity.edu.in on 1 December 2026
// and keeps its source link. Facts change — the bot always points users to the official site.
// Edit this file to update what the bot knows.

const SITE = 'https://jecrcuniversity.edu.in';
export const CHECKED_ON = '1 December 2026';

export const COLLEGE = {
  name: 'JECRC University',
  short: 'JU',
  city: 'Jaipur, Rajasthan',
  website: SITE,
  email: 'admission@jecrcu.edu.in',
  phone: '1800-120-5616',
};

export const FACTS = [
  {
    id: 'about', title: 'About JECRC University',
    keywords: ['about', 'university', 'ugc', 'recognised', 'recognized', 'approved', 'established', 'private', 'naac', 'nirf', 'ranking', 'accreditation', 'campus size', 'acre'],
    text: 'JECRC University is a private university in Jaipur established under the JECRC University Act, 2012, and recognised by the UGC under Sections 2(f) and 12(B) of the UGC Act, 1956. The campus is about 32 acres. (A NAAC grade is not stated on the pages this bot was built from — please check the official website.)',
    source: `${SITE}/faq/`,
  },
  {
    id: 'courses', title: 'Schools and programmes',
    keywords: ['course', 'courses', 'program', 'programme', 'programs', 'branch', 'branches', 'school', 'schools', 'offer', 'btech', 'b.tech', 'bca', 'mca', 'mba', 'bba', 'law', 'llb', 'design', 'bdes', 'b.des', 'science', 'bsc', 'b.sc', 'ba', 'phd', 'mtech', 'cse', 'ece', 'civil', 'mechanical', 'hotel', 'hospitality', 'journalism'],
    text: 'Schools include: Engineering & Technology (B.Tech CSE with specialisations such as AI & Data Science, Cyber Security, Cloud Computing; Civil, ECE, Mechanical; M.Tech), Computer Applications (BCA, MCA), Jaipur School of Business (BBA, B.Com, MBA), Law (B.A./B.Sc./BBA LL.B (Hons.), LL.M), Jaipur School of Design (B.Des, BVA, M.Des), Sciences (B.Sc. Hons. Forensic Science, Biotechnology, Microbiology; M.Sc.), Humanities & Social Sciences, Mass Communication, Economics, Hospitality (B.Sc. Hotel Management) and Allied Health Sciences, plus Ph.D. programmes. Most UG programmes are 4 years (Honours) or 3 years (Pass).',
    source: SITE,
  },
  {
    id: 'status', title: 'Admission status (2026-27)',
    keywords: ['open', 'closed', 'admission open', 'admissions open', 'still', 'available', 'seats', 'last date', 'deadline', 'cutoff', 'session', '2026', '2027', 'late'],
    text: 'As per the official website, applications and admissions are CLOSED for UG, PG, Lateral/Migration and Executive Education for the academic year 2026-27 (the final cut-off was 31 August 2026). Please check the official website or call 1800-120-5616 for the next intake.',
    source: `${SITE}/important-instructions-students-of-application-and-admission/`,
  },
  {
    id: 'admission', title: 'How to apply',
    keywords: ['admission', 'admissions', 'apply', 'application', 'process', 'procedure', 'form', 'register', 'join', 'counselling', 'counseling', 'how to get', 'steps', 'seat', 'allotment'],
    text: 'Steps: 1) fill the online application form (application fee ₹1,000; ₹1,500 for Ph.D.) and note your application number, 2) attend in-person counselling with original documents, 3) document verification, 4) pay the fee (DD, card or ERP portal) — the seat is allotted only after fee payment.',
    source: `${SITE}/important-instructions-students-of-application-and-admission/`,
  },
  {
    id: 'exams', title: 'Entrance exams accepted',
    keywords: ['entrance', 'exam', 'exams', 'jee', 'jee main', 'cuet', 'clat', 'cat', 'mat', 'xat', 'merit', 'criteria', 'admission criteria', 'selection', 'eligibility', 'eligible', 'basis', 'portfolio', 'jet', 'test'],
    text: 'B.Tech: merit on JEE Main, then CUET-UG, then Class XII marks for remaining seats. Other UG: CUET-UG where held, then Class XII marks. Integrated Law: CLAT first, then CUET-UG, then qualifying exam. MBA: CAT / MAT / XAT scores plus Group Discussion and Interview. PG: CUET-PG first, then qualifying exam. B.Des and BVA: portfolio assessment and interview. (No separate "JET" test is mentioned on the official admission instructions.)',
    source: `${SITE}/important-instructions-students-of-application-and-admission/`,
  },
  {
    id: 'fees', title: 'Fees and payment',
    keywords: ['fee', 'fees', 'tuition', 'cost', 'price', 'pay', 'payment', 'instalment', 'installment', 'how much', 'charges', 'late fee'],
    text: 'Programme-wise tuition fees differ and are listed on each programme page of the official website. The 2026-27 fee is paid in two instalments: the first at admission and the second by 15 November 2026; late fee is ₹500 per day for up to 10 days. Hostel and transport fees are separate.',
    source: `${SITE}/important-instructions-students-of-application-and-admission/`,
  },
  {
    id: 'hostel', title: 'Hostel',
    keywords: ['hostel', 'hostels', 'room', 'rooms', 'stay', 'accommodation', 'warden', 'pg', 'ac', 'non-ac', 'sharing', 'girls hostel', 'boys hostel'],
    text: 'Separate hostels for boys and girls, apartment-style: individual rooms with a common living room shared by 3–4 students. Annual fee: AC three-seater (single occupancy) ₹1,72,000; non-AC three-seater ₹1,42,000; non-AC four-seater ₹1,27,000; plus a one-time ₹5,000 registration fee (non-refundable). Charged for 10 months, GST extra. Common room with free internet; optional gym ₹1,000 per semester. (Mess details are not stated on the pages used — ask the hostel office.)',
    source: `${SITE}/faq/`,
  },
  {
    id: 'transport', title: 'Location & transport',
    keywords: ['location', 'address', 'where is', 'located', 'campus address', 'reach', 'bus', 'buses', 'transport', 'route', 'routes', 'sitapura', 'map', 'distance'],
    text: 'Address: Plot No. IS-2036 to 2039, Ramchandrapura Industrial Area, Vidhani, Sitapura Extension, Jaipur – 303905, Rajasthan. The university runs its own bus fleet on a paid basis: ₹55,000 per year for 2026-27 (₹33,000 at admission + ₹22,000 in the second semester).',
    source: `${SITE}/contact-us/`,
  },
  {
    id: 'placements', title: 'Placements (2025-26)',
    keywords: ['placement', 'placements', 'package', 'packages', 'salary', 'lpa', 'recruiter', 'recruiters', 'company', 'companies', 'job', 'jobs', 'highest', 'average', 'offers', 'internship'],
    text: 'As per the university placements page for 2025-26: 2,104+ on-campus offers from 200+ companies (till 31 March 2026); highest package ₹33 LPA and average ₹6 LPA across all schools (technical programmes: average ₹6.45 LPA). Recruiters named include Microsoft, Amazon, Google, TCS, Infosys, Wipro, IBM, Cisco, Deloitte and Flipkart. These are the university\'s own published figures.',
    source: `${SITE}/placements/`,
  },
  {
    id: 'facilities', title: 'Campus facilities & clubs',
    keywords: ['facility', 'facilities', 'library', 'lab', 'labs', 'sports', 'gym', 'campus', 'canteen', 'cafeteria', 'medical', 'clubs', 'club', 'ncc', 'nss', 'mun', 'counselling cell', 'activities', 'fest'],
    text: 'Central Library (textbooks, reference books, journals and online journal access), sports, gymnasium, cafeteria and a medical facility. Student life includes cultural clubs and technical communities, MUN Society, NCC, NSS and a Maker Space. The Mpower Cell offers free, confidential counselling.',
    source: `${SITE}/faq/`,
  },
  {
    id: 'scholarship', title: 'Scholarships',
    keywords: ['scholarship', 'scholarships', 'discount', 'waiver', 'concession', 'merit scholarship', 'financial aid'],
    text: 'Scholarships are offered to deserving candidates based on the last qualifying examination. Exact amounts and criteria are on the official scholarship page.',
    source: `${SITE}/scholarship/`,
  },
  {
    id: 'contact', title: 'Contact',
    keywords: ['contact', 'phone', 'call', 'email', 'mail', 'number', 'helpline', 'toll free', 'office', 'talk', 'human', 'person', 'website'],
    text: `Admissions helpline (toll-free): ${'1800-120-5616'}. Admission email: admission@jecrcu.edu.in. Website: ${SITE}. National Anti-Ragging Helpline: 1800-180-5522.`,
    source: `${SITE}/contact-us/`,
  },
];

// Everything as one block for the model's system prompt (with sources)
export function factsAsText() {
  return FACTS.map((f) => `[${f.title}] ${f.text} (source: ${f.source})`).join('\n');
}

// ---------- demo-mode retrieval: keyword scoring ----------
const STOP = new Set(['the', 'a', 'an', 'is', 'are', 'what', 'about', 'for', 'of', 'in', 'to', 'and', 'do', 'you', 'i', 'me', 'my', 'can', 'tell', 'please', 'there', 'at', 'how', 'it', 'this', 'that', 'your', 'jecrc', 'ju', 'college', 'university', 'kya', 'hai', 'ka', 'ki', 'ke']);
const tokens = (s) => s.toLowerCase().replace(/[^a-z0-9.\-\s]/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w));

// Course names only tell WHICH course, not WHAT the user wants (fees? admission?) → low score.
const WEAK = new Set(['btech', 'b.tech', 'bca', 'mca', 'mba', 'bba', 'cse', 'ece', 'civil', 'mechanical', 'ba', 'bsc', 'b.sc', 'phd', 'mtech', '2026', '2027', 'where', 'ac']);
// "fee", "open" describe an attribute; the noun next to them ("bus", "hostel", "library") is the real topic.
const ATTR = new Set(['fee', 'fees', 'cost', 'price', 'charges', 'how much', 'pay', 'open', 'test', 'exam']);

export function searchFacts(query, limit = 2) {
  const q = query.toLowerCase();
  const words = tokens(query);
  const scored = FACTS.map((f) => {
    let score = 0;
    for (const k of f.keywords) {
      if (k.includes(' ') ? q.includes(k) : words.includes(k)) score += WEAK.has(k) ? 1 : ATTR.has(k) ? 2 : 3;
      else if (words.some((w) => w.length > 3 && (k.startsWith(w) || w.startsWith(k)))) score += 1;
    }
    return { f, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.f);
}
