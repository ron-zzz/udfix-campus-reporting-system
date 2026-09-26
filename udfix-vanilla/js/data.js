// Static reference data + seed reports for UD-Fix (mock/demo only).
// Ported directly from the original React app's mockData.js — values are unchanged.

export const BUILDINGS = [
  'ICT Building',
];

export const CATEGORIES = [
  'Facility Damage',
  'Electrical Issue',
  'Plumbing Issue',
  'Sanitation Concern',
  'Classroom Equipment',
  'IT Equipment',
  'Internet or Network',
  'Air Conditioning or Ventilation',
  'Safety Concern',
  'Accessibility Concern',
  'Other',
];

export const SEVERITIES = ['Minor', 'Moderate', 'Major', 'Critical'];

export const STATUSES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Waiting for Information',
  'Resolved',
  'Closed',
  'Duplicate',
];

export const DEPARTMENTS = [
  'Physical Plant Office',
  'Campus Maintenance',
  'Plumbing Department',
  'Electrical Department',
  'Sanitation Services',
  'IT Services',
  'Safety & Security',
];

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'fil', label: 'Filipino' },
  { code: 'ceb', label: 'Cebuano' },
];

export const SEVERITY_COLOR = {
  Minor: 'sev-minor',
  Moderate: 'sev-moderate',
  Major: 'sev-major',
  Critical: 'sev-critical',
};

export const STATUS_COLOR = {
  Submitted: 'st-submitted',
  'Under Review': 'st-review',
  Assigned: 'st-assigned',
  'In Progress': 'st-progress',
  'Waiting for Information': 'st-waiting',
  Resolved: 'st-resolved',
  Closed: 'st-closed',
  Duplicate: 'st-duplicate',
  Pending: 'st-waiting',
};

// Deterministic placeholder "photo" swatches — no broken image links, no external fetches.
const PALETTE = ['#1e3a2a', '#173327', '#20402d', '#1a3d33', '#233d1a', '#2d3d1a'];
export function evidenceColor(seed) {
  return PALETTE[seed % PALETTE.length];
}

const NOW = new Date('2026-09-13T09:00:00');
function daysAgo(n) {
  const d = new Date(NOW);
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export const SEED_REPORTS = [
  { id: 'ICT-2026-001', title: 'Cracked wall near stairwell', description: 'A large crack has formed on the wall beside the stairwell on the 2nd floor. It appears to be widening over the past week and there is some visible debris on the floor.', category: 'Facility Damage', building: 'ICT Building', room: 'Room 201', severity: 'Major', status: 'In Progress', department: 'Physical Plant Office', anonymous: false, language: 'en', reporter: 'Maria Santos', date: daysAgo(11), aiConfidence: 92, isDuplicate: false, isAnomaly: false, images: 1,
    comments: [ { author: 'Facilities Staff', text: 'Inspected the wall, scheduling repair crew.', date: daysAgo(9) }, { author: 'Admin', text: 'Escalated to Physical Plant Office for structural review.', date: daysAgo(10) } ],
    timeline: [ { status: 'Submitted', date: daysAgo(11) }, { status: 'Under Review', date: daysAgo(10) }, { status: 'Assigned', date: daysAgo(10) }, { status: 'In Progress', date: daysAgo(9) } ] },
  { id: 'ICT-2026-002', title: 'Broken classroom chair set', description: 'Six chairs in the room have broken legs or backrests, creating a risk of falls for students during lectures.', category: 'Classroom Equipment', building: 'ICT Building', room: 'Room 104', severity: 'Minor', status: 'Assigned', department: 'Campus Maintenance', anonymous: false, language: 'en', reporter: 'John Dela Cruz', date: daysAgo(9), aiConfidence: 88, isDuplicate: false, isAnomaly: false, images: 2,
    comments: [ { author: 'Admin', text: 'Assigned to Campus Maintenance for chair replacement.', date: daysAgo(8) } ],
    timeline: [ { status: 'Submitted', date: daysAgo(9) }, { status: 'Under Review', date: daysAgo(8) }, { status: 'Assigned', date: daysAgo(8) } ] },
  { id: 'ICT-2026-003', title: 'Flickering lights in lab', description: 'The fluorescent lights above workstation rows 3 and 4 flicker constantly, making it hard to read screens and causing eye strain.', category: 'Electrical Issue', building: 'ICT Building', room: 'Room Lab 3', severity: 'Moderate', status: 'Resolved', department: 'Electrical Department', anonymous: false, language: 'en', reporter: 'Ana Reyes', date: daysAgo(23), aiConfidence: 90, isDuplicate: false, isAnomaly: false, images: 1,
    comments: [],
    timeline: [ { status: 'Submitted', date: daysAgo(23) }, { status: 'Under Review', date: daysAgo(22) }, { status: 'Assigned', date: daysAgo(21) }, { status: 'In Progress', date: daysAgo(21) }, { status: 'Resolved', date: daysAgo(20) } ] },
  { id: 'ICT-2026-004', title: 'Loose ceiling tile with water stains', description: 'A ceiling tile near the entrance has come loose and shows brown water stains, suggesting a leak above.', category: 'Plumbing Issue', building: 'ICT Building', room: 'Main Hallway', severity: 'Major', status: 'Under Review', department: 'Plumbing Department', anonymous: false, language: 'en', reporter: 'Carlo Ibarra', date: daysAgo(5), aiConfidence: 84, isDuplicate: false, isAnomaly: false, images: 2,
    comments: [],
    timeline: [ { status: 'Submitted', date: daysAgo(5) }, { status: 'Under Review', date: daysAgo(4) } ] },
  { id: 'ICT-2026-005', title: 'Broken exit sign', description: 'The illuminated exit sign above the side door is not lighting up at night.', category: 'Electrical Issue', building: 'ICT Building', room: 'Side Exit', severity: 'Moderate', status: 'Submitted', department: 'Electrical Department', anonymous: true, language: 'en', reporter: 'Anonymous', date: daysAgo(3), aiConfidence: 79, isDuplicate: false, isAnomaly: false, images: 0,
    comments: [],
    timeline: [ { status: 'Submitted', date: daysAgo(3) } ] },
  { id: 'ICT-2026-006', title: 'Clogged restroom drain', description: 'The sink in the restroom is draining very slowly and starting to smell.', category: 'Sanitation Concern', building: 'ICT Building', room: 'Restroom 2F', severity: 'Moderate', status: 'In Progress', department: 'Sanitation Services', anonymous: false, language: 'en', reporter: 'Liza Mendoza', date: daysAgo(8), aiConfidence: 85, isDuplicate: false, isAnomaly: false, images: 1,
    comments: [],
    timeline: [ { status: 'Submitted', date: daysAgo(8) }, { status: 'Under Review', date: daysAgo(7) }, { status: 'Assigned', date: daysAgo(7) }, { status: 'In Progress', date: daysAgo(6) } ] },
  { id: 'ICT-2026-007', title: 'Exposed wiring near workstation', description: 'Exposed wires are visible near a workstation power strip — looks dangerous.', category: 'Electrical Issue', building: 'ICT Building', room: 'Room 305', severity: 'Critical', status: 'Submitted', department: 'Electrical Department', anonymous: false, language: 'en', reporter: 'Miguel Torres', date: daysAgo(2), aiConfidence: 96, isDuplicate: false, isAnomaly: true, images: 2,
    comments: [],
    timeline: [ { status: 'Submitted', date: daysAgo(2) } ] },
  { id: 'ICT-2026-008', title: 'Cracked wall near stairwell (again)', description: 'Same crack near the stairwell seems to still be there, reporting again.', category: 'Facility Damage', building: 'ICT Building', room: 'Room 201', severity: 'Major', status: 'Duplicate', department: 'Physical Plant Office', anonymous: false, language: 'en', reporter: 'Pia Fernandez', date: daysAgo(10), aiConfidence: 81, isDuplicate: true, duplicateOf: 'ICT-2026-001', isAnomaly: false, images: 1,
    comments: [],
    timeline: [ { status: 'Submitted', date: daysAgo(10) }, { status: 'Duplicate', date: daysAgo(9) } ] },
  { id: 'ICT-2026-009', title: 'Slow wifi in lecture hall', description: 'The wifi connection in the lecture hall keeps dropping during class.', category: 'Internet or Network', building: 'ICT Building', room: 'Lecture Hall A', severity: 'Minor', status: 'Assigned', department: 'IT Services', anonymous: false, language: 'en', reporter: 'Ella Cruz', date: daysAgo(15), aiConfidence: 77, isDuplicate: false, isAnomaly: false, images: 0,
    comments: [],
    timeline: [ { status: 'Submitted', date: daysAgo(15) }, { status: 'Under Review', date: daysAgo(13) }, { status: 'Assigned', date: daysAgo(12) } ] },
  { id: 'ICT-2026-010', title: 'AC unit leaking water', description: 'The air conditioning unit is dripping water onto the floor, creating a slip hazard.', category: 'Air Conditioning or Ventilation', building: 'ICT Building', room: 'Room 210', severity: 'Major', status: 'In Progress', department: 'Campus Maintenance', anonymous: false, language: 'en', reporter: 'Noel Ramos', date: daysAgo(4), aiConfidence: 87, isDuplicate: false, isAnomaly: false, images: 1,
    comments: [],
    timeline: [ { status: 'Submitted', date: daysAgo(4) }, { status: 'Under Review', date: daysAgo(4) }, { status: 'Assigned', date: daysAgo(3) }, { status: 'In Progress', date: daysAgo(3) } ] },
  { id: 'ICT-2026-011', title: 'Broken ramp railing', description: 'The railing on the accessibility ramp is loose and wobbles when used.', category: 'Accessibility Concern', building: 'ICT Building', room: 'Main Ramp', severity: 'Major', status: 'Waiting for Information', department: 'Physical Plant Office', anonymous: false, language: 'en', reporter: 'Grace Lim', date: daysAgo(6), aiConfidence: 83, isDuplicate: false, isAnomaly: false, images: 1,
    comments: [],
    timeline: [ { status: 'Submitted', date: daysAgo(6) }, { status: 'Under Review', date: daysAgo(5) }, { status: 'Waiting for Information', date: daysAgo(5) } ] },
  { id: 'ICT-2026-012', title: 'Foul smell near cafeteria drain', description: 'A strong odor is coming from the drain outside the cafeteria.', category: 'Sanitation Concern', building: 'ICT Building', room: 'Room Cafeteria Exterior', severity: 'Moderate', status: 'Closed', department: 'Sanitation Services', anonymous: false, language: 'ceb', reporter: 'Bea Villaruel', date: daysAgo(30), aiConfidence: 86, isDuplicate: false, isAnomaly: false, images: 1,
    comments: [ { author: 'Admin', text: 'Drain cleared and disinfected. Closing ticket.', date: daysAgo(26) } ],
    timeline: [ { status: 'Submitted', date: daysAgo(30) }, { status: 'Under Review', date: daysAgo(29) }, { status: 'Assigned', date: daysAgo(28) }, { status: 'In Progress', date: daysAgo(27) }, { status: 'Resolved', date: daysAgo(26) }, { status: 'Closed', date: daysAgo(26) } ] },
];

export const DEMO_REPORTS = [
  { id: 'DEMO-ICT-001', title: 'Sample submitted report: flickering hallway lights', description: 'The hallway lights in the ICT Building are flickering at irregular intervals, creating a safety concern for students at night.', category: 'Electrical Issue', building: 'ICT Building', room: 'Second Floor Hallway', severity: 'Moderate', status: 'Submitted', department: 'Electrical Department', anonymous: false, language: 'en', reporter: 'Demo Administrator', date: '2026-09-24', aiConfidence: 91, isDuplicate: false, isAnomaly: false, images: 1, isSample: true,
    comments: [ { author: 'Demo Admin', text: 'Sample report for presentation.', date: '2026-09-24' } ], timeline: [ { status: 'Submitted', date: '2026-09-24' } ] },
  { id: 'DEMO-ICT-002', title: 'Sample pending report: damaged workstation chair', description: 'One workstation chair in the ICT labs is unstable and needs replacement before the next class session.', category: 'Classroom Equipment', building: 'ICT Building', room: 'ICT Lab 2', severity: 'Major', status: 'Pending', department: 'Campus Maintenance', anonymous: false, language: 'en', reporter: 'Demo Administrator', date: '2026-09-23', aiConfidence: 88, isDuplicate: false, isAnomaly: false, images: 2, isSample: true,
    comments: [ { author: 'Demo Admin', text: 'Awaiting vendor approval for replacement.', date: '2026-09-23' } ], timeline: [ { status: 'Submitted', date: '2026-09-23' }, { status: 'Pending', date: '2026-09-23' } ] },
  { id: 'DEMO-ICT-003', title: 'Sample in-progress report: leaking ceiling tile', description: 'Water is dripping from a ceiling tile in the ICT Building server room and needs immediate inspection.', category: 'Plumbing Issue', building: 'ICT Building', room: 'Server Room', severity: 'Critical', status: 'In Progress', department: 'Plumbing Department', anonymous: false, language: 'en', reporter: 'Demo Administrator', date: '2026-09-22', aiConfidence: 95, isDuplicate: false, isAnomaly: true, images: 3, isSample: true,
    comments: [ { author: 'Demo Admin', text: 'Repair crew is currently investigating the leak.', date: '2026-09-22' } ], timeline: [ { status: 'Submitted', date: '2026-09-22' }, { status: 'Assigned', date: '2026-09-22' }, { status: 'In Progress', date: '2026-09-22' } ] },
  { id: 'DEMO-ICT-004', title: 'Sample resolved report: broken access door sensor', description: 'The entry sensor on the ICT Building side door was replaced and tested successfully.', category: 'Safety and Security', building: 'ICT Building', room: 'Side Entrance', severity: 'Moderate', status: 'Resolved', department: 'Safety & Security', anonymous: false, language: 'en', reporter: 'Demo Administrator', date: '2026-09-20', aiConfidence: 89, isDuplicate: false, isAnomaly: false, images: 1, isSample: true,
    comments: [ { author: 'Demo Admin', text: 'Sensor replaced and access tests passed.', date: '2026-09-20' } ], timeline: [ { status: 'Submitted', date: '2026-09-20' }, { status: 'Resolved', date: '2026-09-20' } ] },
  { id: 'DEMO-ICT-005', title: 'Sample critical report: exposed wiring by workstation', description: 'Exposed electrical wires near a workstation in the ICT Building pose an immediate safety hazard.', category: 'Electrical Issue', building: 'ICT Building', room: 'Workstation Pod 4', severity: 'Critical', status: 'Submitted', department: 'Electrical Department', anonymous: false, language: 'en', reporter: 'Demo Administrator', date: '2026-09-19', aiConfidence: 97, isDuplicate: false, isAnomaly: true, images: 2, isSample: true,
    comments: [ { author: 'Demo Admin', text: 'Electrical team has been notified immediately.', date: '2026-09-19' } ], timeline: [ { status: 'Submitted', date: '2026-09-19' } ] },
];

export const SEED_NOTIFICATIONS = [
  { id: 'n1', title: 'Report status updated', body: 'SS-2026-001 is now In Progress.', date: '2h ago', read: false, type: 'info' },
  { id: 'n2', title: 'Critical report flagged', body: 'SS-2026-007 marked as Critical.', date: '5h ago', read: false, type: 'critical' },
  { id: 'n3', title: 'Report resolved', body: 'SS-2026-003 has been resolved.', date: '1d ago', read: true, type: 'success' },
  { id: 'n4', title: 'Possible duplicate detected', body: 'SS-2026-008 flagged as a duplicate of SS-2026-001.', date: '2d ago', read: true, type: 'warning' },
  { id: 'n5', title: 'New comment added', body: 'Facilities Staff commented on SS-2026-006.', date: '3d ago', read: true, type: 'info' },
];

export const MONTHLY_TRENDS = [
  { month: 'Jan', reports: 9 }, { month: 'Feb', reports: 11 }, { month: 'Mar', reports: 15 },
  { month: 'Apr', reports: 10 }, { month: 'May', reports: 8 }, { month: 'Jun', reports: 6 },
  { month: 'Jul', reports: 14 }, { month: 'Aug', reports: 22 }, { month: 'Sep', reports: 19 },
];

// Very small keyword table to drive the *simulated* AI assessment — not a real model.
// This mirrors the original project's fallback logic exactly and is left untouched in spirit.
export function simulateAssessment({ title = '', description = '' }) {
  const text = (title + ' ' + description).toLowerCase();
  const rules = [
    { kw: ['crack', 'wall', 'ceiling', 'structural'], category: 'Facility Damage', dept: 'Physical Plant Office', severity: 'Major' },
    { kw: ['wire', 'wiring', 'electric', 'flicker', 'light', 'outlet'], category: 'Electrical Issue', dept: 'Electrical Department', severity: 'Critical' },
    { kw: ['leak', 'pipe', 'faucet', 'drain', 'water', 'plumb'], category: 'Plumbing Issue', dept: 'Plumbing Department', severity: 'Major' },
    { kw: ['smell', 'restroom', 'sanit', 'dirty', 'trash', 'odor'], category: 'Sanitation Concern', dept: 'Sanitation Services', severity: 'Moderate' },
    { kw: ['chair', 'desk', 'projector', 'classroom', 'equipment'], category: 'Classroom Equipment', dept: 'Campus Maintenance', severity: 'Minor' },
    { kw: ['computer', 'laptop', 'wifi', 'network', 'printer'], category: 'IT Equipment', dept: 'IT Services', severity: 'Minor' },
    { kw: ['handrail', 'fire', 'unsafe', 'danger', 'security', 'theft'], category: 'Safety Concern', dept: 'Safety & Security', severity: 'Critical' },
    { kw: ['ramp', 'wheelchair', 'accessib', 'disab'], category: 'Accessibility Concern', dept: 'Physical Plant Office', severity: 'Major' },
  ];
  const match = rules.find((r) => r.kw.some((k) => text.includes(k)));
  const fallback = { category: 'Other', dept: 'Campus Maintenance', severity: 'Minor' };
  const picked = match || fallback;
  const confidence = match ? 82 + Math.min(15, text.length % 16) : 63;
  const languageGuess = /[ñÑ]|ng |mga |po$|opo|salamat/.test(text)
    ? 'fil'
    : /kanang|kani|maayo|dili|unsa/.test(text)
    ? 'ceb'
    : 'en';
  return {
    category: picked.category,
    department: picked.dept,
    severity: picked.severity,
    confidence,
    detectedLanguage: languageGuess,
    possibleDuplicate: text.includes('crack') && text.includes('stairwell'),
    anomaly: picked.severity === 'Critical' || text.includes('exposed') || text.includes('smoke'),
  };
}
