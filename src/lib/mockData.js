// Static reference data + seed reports for SafeSumbong (mock/demo only).

export const BUILDINGS = [
  'Aklatang Emilio Aguinaldo',
  'Mariano Brothers Hall',
  'Don Placido Campus Hall',
  'Vito Cruz Hall',
  'Jorge B. Vargas Hall',
  'Engr. Virata Hall',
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
];

export const SEVERITIES = ['Severe', 'Moderate', 'Mild'];

export function normalizeSeverity(severity) {
  if (severity === 'Critical' || severity === 'Major') return 'Severe';
  if (severity === 'Minor') return 'Mild';
  return SEVERITIES.includes(severity) ? severity : 'Mild';
}

export const STATUSES = ['Submitted', 'Under Review', 'In Progress', 'Resolved'];
export const STATUS_FILTER_OPTIONS = STATUSES;

export function normalizeStatus(status) {
  const legacyStatuses = {
    Assigned: 'In Progress',
    'Waiting for Information': 'Under Review',
    Closed: 'Resolved',
    Duplicate: 'Resolved',
    Pending: 'Submitted',
  };
  const normalizedStatus = legacyStatuses[status] || status;
  return STATUSES.includes(normalizedStatus) ? normalizedStatus : 'Submitted';
}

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
];

export const SEVERITY_COLOR = {
  Mild: { bg: 'bg-brand-500/15', text: 'text-brand-400', dot: 'bg-brand-500' },
  Moderate: { bg: 'bg-amber-500/15', text: 'text-amber-400', dot: 'bg-amber-500' },
  Severe: { bg: 'bg-red-500/15', text: 'text-red-400', dot: 'bg-red-500' },
};

export const STATUS_COLOR = {
  Submitted: { bg: 'bg-sky-500/15', text: 'text-sky-400' },
  'Under Review': { bg: 'bg-amber-500/15', text: 'text-amber-400' },
  'In Progress': { bg: 'bg-brand-500/15', text: 'text-brand-400' },
  Resolved: { bg: 'bg-emerald-500/15', text: 'text-emerald-400' },
};

// Deterministic placeholder "photo" swatches — no broken image links, no external fetches.
export function evidenceColor(seed) {
  const palette = ['#1e3a2a', '#173327', '#20402d', '#1a3d33', '#233d1a', '#2d3d1a'];
  return palette[seed % palette.length];
}

const now = new Date('2026-09-13T09:00:00');
function daysAgo(n) {
  const d = new Date(now);
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export const SEED_REPORTS = [
  {
    id: 'SS-2026-001',
    title: 'Cracked wall near stairwell',
    description:
      'A large crack has formed on the wall beside the stairwell on the 2nd floor. It appears to be widening over the past week and there is some visible debris on the floor.',
    category: 'Facility Damage',
    building: 'Aklatang Emilio Aguinaldo',
    room: 'Room 201',
    severity: 'Major',
    status: 'In Progress',
    department: 'Physical Plant Office',
    anonymous: false,
    language: 'en',
    reporter: 'Maria Santos',
    date: daysAgo(11),
    aiConfidence: 92,
    isDuplicate: false,
    isAnomaly: false,
    images: 1,
    comments: [
      { author: 'Facilities Staff', text: 'Inspected the wall, scheduling repair crew.', date: daysAgo(9) },
      { author: 'Admin', text: 'Escalated to Physical Plant Office for structural review.', date: daysAgo(10) },
    ],
    timeline: [
      { status: 'Submitted', date: daysAgo(11) },
      { status: 'Under Review', date: daysAgo(10) },
      { status: 'Assigned', date: daysAgo(10) },
      { status: 'In Progress', date: daysAgo(9) },
    ],
  },
  {
    id: 'SS-2026-002',
    title: 'Broken classroom chair set',
    description:
      'Six chairs in the room have broken legs or backrests, creating a risk of falls for students during lectures.',
    category: 'Classroom Equipment',
    building: 'Mariano Brothers Hall',
    room: 'Room 104',
    severity: 'Minor',
    status: 'Assigned',
    department: 'Campus Maintenance',
    anonymous: false,
    language: 'en',
    reporter: 'John Dela Cruz',
    date: daysAgo(9),
    aiConfidence: 88,
    isDuplicate: false,
    isAnomaly: false,
    images: 2,
    comments: [{ author: 'Admin', text: 'Assigned to Campus Maintenance for chair replacement.', date: daysAgo(8) }],
    timeline: [
      { status: 'Submitted', date: daysAgo(9) },
      { status: 'Under Review', date: daysAgo(8) },
      { status: 'Assigned', date: daysAgo(8) },
    ],
  },
  {
    id: 'SS-2026-003',
    title: 'Flickering lights in lab',
    description:
      'The fluorescent lights above workstation rows 3 and 4 flicker constantly, making it hard to read screens and causing eye strain.',
    category: 'Electrical Issue',
    building: 'Engr. Virata Hall',
    room: 'Room Lab 3',
    severity: 'Moderate',
    status: 'Resolved',
    department: 'Electrical Department',
    anonymous: false,
    language: 'en',
    reporter: 'Angela Reyes',
    date: daysAgo(23),
    aiConfidence: 95,
    isDuplicate: false,
    isAnomaly: false,
    images: 1,
    comments: [
      { author: 'Facilities Staff', text: 'Replaced ballast and tubes, tested for 24 hours — no flicker.', date: daysAgo(20) },
    ],
    timeline: [
      { status: 'Submitted', date: daysAgo(23) },
      { status: 'Under Review', date: daysAgo(22) },
      { status: 'Assigned', date: daysAgo(21) },
      { status: 'In Progress', date: daysAgo(21) },
      { status: 'Resolved', date: daysAgo(20) },
    ],
  },
  {
    id: 'SS-2026-004',
    title: 'Leaking ceiling during rain',
    description:
      'Water drips from the ceiling near the lobby entrance whenever it rains heavily, creating a slipping hazard on the tiled floor.',
    category: 'Plumbing Issue',
    building: 'Aklatang Emilio Aguinaldo',
    room: 'Room Lobby',
    severity: 'Major',
    status: 'Under Review',
    department: 'Plumbing Department',
    anonymous: true,
    language: 'fil',
    reporter: 'Anonymous',
    date: daysAgo(5),
    aiConfidence: 90,
    isDuplicate: false,
    isAnomaly: true,
    images: 2,
    comments: [],
    timeline: [
      { status: 'Submitted', date: daysAgo(5) },
      { status: 'Under Review', date: daysAgo(4) },
    ],
  },
  {
    id: 'SS-2026-005',
    title: 'Unsanitary restroom condition',
    description:
      'The 3rd floor restroom has clogged sinks, no soap or tissue, and a persistent bad odor for several days now.',
    category: 'Sanitation Concern',
    building: 'Vito Cruz Hall',
    room: 'Room 3F Restroom',
    severity: 'Moderate',
    status: 'Submitted',
    department: 'Sanitation Services',
    anonymous: true,
    language: 'ceb',
    reporter: 'Anonymous',
    date: daysAgo(3),
    aiConfidence: 84,
    isDuplicate: false,
    isAnomaly: false,
    images: 1,
    comments: [],
    timeline: [{ status: 'Submitted', date: daysAgo(3) }],
  },
  {
    id: 'SS-2026-006',
    title: 'Broken projector in classroom',
    description:
      'The ceiling-mounted projector no longer turns on. Instructors have had to reschedule presentations to another room.',
    category: 'IT Equipment',
    building: 'Don Placido Campus Hall',
    room: 'Room 305',
    severity: 'Minor',
    status: 'In Progress',
    department: 'IT Services',
    anonymous: false,
    language: 'en',
    reporter: 'Kevin Ramos',
    date: daysAgo(8),
    aiConfidence: 87,
    isDuplicate: false,
    isAnomaly: false,
    images: 1,
    comments: [{ author: 'Facilities Staff', text: 'Replacement unit ordered, ETA 3 days.', date: daysAgo(6) }],
    timeline: [
      { status: 'Submitted', date: daysAgo(8) },
      { status: 'Under Review', date: daysAgo(7) },
      { status: 'Assigned', date: daysAgo(7) },
      { status: 'In Progress', date: daysAgo(6) },
    ],
  },
  {
    id: 'SS-2026-007',
    title: 'Loose handrail on stairs',
    description:
      'The handrail on the south stairwell is loose and wobbles significantly when used, posing a fall risk especially during rush hours.',
    category: 'Safety and Security',
    building: 'Jorge B. Vargas Hall',
    room: 'Room Stairwell S',
    severity: 'Critical',
    status: 'Submitted',
    department: 'Safety & Security',
    anonymous: false,
    language: 'en',
    reporter: 'Patricia Lim',
    date: daysAgo(2),
    aiConfidence: 97,
    isDuplicate: false,
    isAnomaly: true,
    images: 2,
    comments: [],
    timeline: [{ status: 'Submitted', date: daysAgo(2) }],
  },
  {
    id: 'SS-2026-008',
    title: 'Cracked wall near stairwell (2nd report)',
    description:
      'Additional crack noticed near the same stairwell area as an earlier report, appears related to the same structural issue.',
    category: 'Facility Damage',
    building: 'Aklatang Emilio Aguinaldo',
    room: 'Room 201',
    severity: 'Major',
    status: 'Duplicate',
    department: 'Physical Plant Office',
    anonymous: false,
    language: 'en',
    reporter: 'Carlo Villanueva',
    date: daysAgo(10),
    aiConfidence: 91,
    isDuplicate: true,
    duplicateOf: 'SS-2026-001',
    isAnomaly: false,
    images: 1,
    comments: [{ author: 'Admin', text: 'Marked as duplicate of SS-2026-001.', date: daysAgo(9) }],
    timeline: [
      { status: 'Submitted', date: daysAgo(10) },
      { status: 'Duplicate', date: daysAgo(9) },
    ],
  },
  {
    id: 'SS-2026-009',
    title: 'No wheelchair ramp access at side entrance',
    description:
      'The side entrance nearest the parking area has no ramp, forcing wheelchair users to travel a much longer route.',
    category: 'Accessibility Concern',
    building: 'Mariano Brothers Hall',
    room: 'Room Side Entrance',
    severity: 'Major',
    status: 'Assigned',
    department: 'Physical Plant Office',
    anonymous: false,
    language: 'en',
    reporter: 'Grace Fernandez',
    date: daysAgo(15),
    aiConfidence: 89,
    isDuplicate: false,
    isAnomaly: false,
    images: 1,
    comments: [],
    timeline: [
      { status: 'Submitted', date: daysAgo(15) },
      { status: 'Under Review', date: daysAgo(13) },
      { status: 'Assigned', date: daysAgo(12) },
    ],
  },
  {
    id: 'SS-2026-010',
    title: 'Exposed electrical wiring near lockers',
    description:
      'Wiring is exposed and hanging near the locker area, posing an electrocution risk to students passing by.',
    category: 'Electrical Issue',
    building: 'Engr. Virata Hall',
    room: 'Room Locker Bay 1',
    severity: 'Critical',
    status: 'In Progress',
    department: 'Electrical Department',
    anonymous: true,
    language: 'en',
    reporter: 'Anonymous',
    date: daysAgo(4),
    aiConfidence: 96,
    isDuplicate: false,
    isAnomaly: true,
    images: 2,
    comments: [{ author: 'Facilities Staff', text: 'Area cordoned off, repair crew dispatched.', date: daysAgo(3) }],
    timeline: [
      { status: 'Submitted', date: daysAgo(4) },
      { status: 'Under Review', date: daysAgo(4) },
      { status: 'Assigned', date: daysAgo(3) },
      { status: 'In Progress', date: daysAgo(3) },
    ],
  },
  {
    id: 'SS-2026-011',
    title: 'Water fountain not working',
    description: 'The drinking water fountain on the ground floor has had no water pressure for over a week.',
    category: 'Plumbing Issue',
    building: 'Don Placido Campus Hall',
    room: 'Room Ground Floor',
    severity: 'Minor',
    status: 'Waiting for Information',
    department: 'Plumbing Department',
    anonymous: false,
    language: 'fil',
    reporter: 'Michael Torres',
    date: daysAgo(6),
    aiConfidence: 81,
    isDuplicate: false,
    isAnomaly: false,
    images: 0,
    comments: [{ author: 'Facilities Staff', text: 'Need to confirm exact fountain location, please clarify.', date: daysAgo(5) }],
    timeline: [
      { status: 'Submitted', date: daysAgo(6) },
      { status: 'Under Review', date: daysAgo(5) },
      { status: 'Waiting for Information', date: daysAgo(5) },
    ],
  },
  {
    id: 'SS-2026-012',
    title: 'Foul smell from sanitation drain',
    description:
      'A strong sewage-like smell has been coming from the drain outside the cafeteria for the past three days.',
    category: 'Sanitation Concern',
    building: 'Vito Cruz Hall',
    room: 'Room Cafeteria Exterior',
    severity: 'Moderate',
    status: 'Closed',
    department: 'Sanitation Services',
    anonymous: false,
    language: 'ceb',
    reporter: 'Bea Villaruel',
    date: daysAgo(30),
    aiConfidence: 86,
    isDuplicate: false,
    isAnomaly: false,
    images: 1,
    comments: [{ author: 'Admin', text: 'Drain cleared and disinfected. Closing ticket.', date: daysAgo(26) }],
    timeline: [
      { status: 'Submitted', date: daysAgo(30) },
      { status: 'Under Review', date: daysAgo(29) },
      { status: 'Assigned', date: daysAgo(28) },
      { status: 'In Progress', date: daysAgo(27) },
      { status: 'Resolved', date: daysAgo(26) },
      { status: 'Closed', date: daysAgo(26) },
    ],
  },
];

export const DEMO_REPORTS = [
  {
    id: 'DEMO-ICT-001',
    title: 'Sample submitted report: flickering hallway lights',
    description: 'The hallway lights in the ICT Building are flickering at irregular intervals, creating a safety concern for students at night.',
    category: 'Electrical Issue',
    building: 'ICT Building',
    zone: 'Hallway',
    floor: '2nd floor',
    room: 'Second Floor Hallway',
    locationDetails: 'Second Floor Hallway',
    severity: 'Moderate',
    status: 'Submitted',
    department: 'Electrical Department',
    anonymous: false,
    language: 'en',
    reporter: 'Demo Administrator',
    date: '2026-09-24',
    aiConfidence: 91,
    isDuplicate: false,
    isAnomaly: false,
    images: 1,
    isSample: true,
    comments: [{ author: 'Demo Admin', text: 'Sample report for presentation.', date: '2026-09-24' }],
    timeline: [{ status: 'Submitted', date: '2026-09-24' }],
  },
  {
    id: 'DEMO-ICT-002',
    title: 'Sample submitted report: damaged workstation chair',
    description: 'One workstation chair in the ICT labs is unstable and needs replacement before the next class session.',
    category: 'Classroom Equipment',
    building: 'ICT Building',
    zone: 'Classrooms',
    floor: '1st floor',
    room: 'ICT Lab 2',
    locationDetails: 'ICT Lab 2',
    severity: 'Major',
    status: 'Pending',
    department: 'Campus Maintenance',
    anonymous: false,
    language: 'en',
    reporter: 'Demo Administrator',
    date: '2026-09-23',
    aiConfidence: 88,
    isDuplicate: false,
    isAnomaly: false,
    images: 2,
    isSample: true,
    comments: [{ author: 'Demo Admin', text: 'Awaiting vendor approval for replacement.', date: '2026-09-23' }],
    timeline: [{ status: 'Submitted', date: '2026-09-23' }, { status: 'Pending', date: '2026-09-23' }],
  },
  {
    id: 'DEMO-ICT-003',
    title: 'Sample in-progress report: leaking ceiling tile',
    description: 'Water is dripping from a ceiling tile in the ICT Building server room and needs immediate inspection.',
    category: 'Plumbing Issue',
    building: 'ICT Building',
    zone: 'IT Dept',
    floor: '2nd floor',
    room: 'Server Room',
    locationDetails: 'Server Room',
    severity: 'Critical',
    status: 'In Progress',
    department: 'Plumbing Department',
    anonymous: false,
    language: 'en',
    reporter: 'Demo Administrator',
    date: '2026-09-22',
    aiConfidence: 95,
    isDuplicate: false,
    isAnomaly: true,
    images: 3,
    isSample: true,
    comments: [{ author: 'Demo Admin', text: 'Repair crew is currently investigating the leak.', date: '2026-09-22' }],
    timeline: [{ status: 'Submitted', date: '2026-09-22' }, { status: 'Assigned', date: '2026-09-22' }, { status: 'In Progress', date: '2026-09-22' }],
  },
  {
    id: 'DEMO-ICT-004',
    title: 'Sample resolved report: broken access door sensor',
    description: 'The entry sensor on the ICT Building side door was replaced and tested successfully.',
    category: 'Safety Concern',
    building: 'ICT Building',
    zone: 'Hallway',
    floor: '1st floor',
    room: 'Side Entrance',
    locationDetails: 'Side Entrance',
    severity: 'Moderate',
    status: 'Resolved',
    department: 'Safety & Security',
    anonymous: false,
    language: 'en',
    reporter: 'Demo Administrator',
    date: '2026-09-20',
    aiConfidence: 89,
    isDuplicate: false,
    isAnomaly: false,
    images: 1,
    isSample: true,
    comments: [{ author: 'Demo Admin', text: 'Sensor replaced and access tests passed.', date: '2026-09-20' }],
    timeline: [{ status: 'Submitted', date: '2026-09-20' }, { status: 'Resolved', date: '2026-09-20' }],
  },
  {
    id: 'DEMO-ICT-005',
    title: 'Sample critical report: exposed wiring by workstation',
    description: 'Exposed electrical wires near a workstation in the ICT Building pose an immediate safety hazard.',
    category: 'Electrical Issue',
    building: 'ICT Building',
    zone: 'Classrooms',
    floor: '1st floor',
    room: 'Workstation Pod 4',
    locationDetails: 'Workstation Pod 4',
    severity: 'Critical',
    status: 'Submitted',
    department: 'Electrical Department',
    anonymous: false,
    language: 'en',
    reporter: 'Demo Administrator',
    date: '2026-09-19',
    aiConfidence: 97,
    isDuplicate: false,
    isAnomaly: true,
    images: 2,
    isSample: true,
    comments: [{ author: 'Demo Admin', text: 'Electrical team has been notified immediately.', date: '2026-09-19' }],
    timeline: [{ status: 'Submitted', date: '2026-09-19' }],
  },
];

export const SEED_NOTIFICATIONS = [
  { id: 'n1', title: 'Report status updated', body: 'SS-2026-001 is now In Progress.', date: '2h ago', read: false, type: 'info', author: 'Admin' },
  { id: 'n2', title: 'Severe report flagged', body: 'SS-2026-007 marked as Severe.', date: '5h ago', read: false, type: 'critical', author: 'Admin' },
  { id: 'n3', title: 'Report resolved', body: 'SS-2026-003 has been resolved.', date: '1d ago', read: true, type: 'success', author: 'Admin' },
  { id: 'n4', title: 'Possible duplicate detected', body: 'SS-2026-008 flagged as a duplicate of SS-2026-001.', date: '2d ago', read: true, type: 'warning', author: 'Admin' },
  { id: 'n5', title: 'New comment added', body: 'Facilities Staff commented on SS-2026-006.', date: '3d ago', read: true, type: 'info', author: 'Facilities Staff' },
];

export const MONTHLY_TRENDS = [
  { month: 'Jan', reports: 9 },
  { month: 'Feb', reports: 11 },
  { month: 'Mar', reports: 15 },
  { month: 'Apr', reports: 10 },
  { month: 'May', reports: 8 },
  { month: 'Jun', reports: 6 },
  { month: 'Jul', reports: 14 },
  { month: 'Aug', reports: 22 },
  { month: 'Sep', reports: 19 },
];

// Very small keyword table to drive the *simulated* AI assessment — not a real model.
export function simulateAssessment({ title = '', description = '', category = '', zone = '', floor = '', severity = '' }) {
  const text = (title + ' ' + description).toLowerCase();
  const rules = [
    { kw: ['crack', 'wall', 'ceiling', 'structural'], category: 'Facility Damage', dept: 'Physical Plant Office', severity: 'Severe' },
    { kw: ['wire', 'wiring', 'electric', 'flicker', 'light', 'outlet'], category: 'Electrical Issue', dept: 'Electrical Department', severity: 'Severe' },
    { kw: ['leak', 'pipe', 'faucet', 'drain', 'water', 'plumb'], category: 'Plumbing Issue', dept: 'Plumbing Department', severity: 'Moderate' },
    { kw: ['smell', 'restroom', 'sanit', 'dirty', 'trash', 'odor'], category: 'Sanitation Concern', dept: 'Sanitation Services', severity: 'Moderate' },
    { kw: ['chair', 'desk', 'projector', 'classroom', 'equipment'], category: 'Classroom Equipment', dept: 'Campus Maintenance', severity: 'Mild' },
    { kw: ['computer', 'laptop', 'wifi', 'network', 'printer'], category: 'IT Equipment', dept: 'IT Services', severity: 'Mild' },
    { kw: ['handrail', 'fire', 'unsafe', 'danger', 'security', 'theft'], category: 'Safety and Security', dept: 'Safety & Security', severity: 'Severe' },
    { kw: ['ramp', 'wheelchair', 'accessib', 'disab'], category: 'Accessibility Concern', dept: 'Physical Plant Office', severity: 'Moderate' },
  ];
  const match = rules.find((r) => r.kw.some((k) => text.includes(k)));
  const fallback = { category: 'Facility Damage', dept: 'Campus Maintenance', severity: 'Mild' };
  const picked = match || fallback;
  let confidence = match ? 82 + Math.min(15, text.length % 16) : 0;
  // Lower confidence when the report does not align with the selected location/severity.
  if (severity && severity !== picked.severity) confidence = Math.max(0, confidence - 25);
  if (category && category !== picked.category) confidence = Math.max(0, confidence - 25);
  if (zone && !text.includes(zone.toLowerCase())) confidence = Math.max(0, confidence - 20);
  const floorToken = floor.toLowerCase().replace(/\s*floor\s*/g, '').trim();
  if (floorToken && !text.includes(floorToken)) confidence = Math.max(0, confidence - 20);
  confidence = Math.min(100, confidence + 5);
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
    anomaly: picked.severity === 'Severe' || text.includes('exposed') || text.includes('smoke') || confidence < 70,
  };
}
