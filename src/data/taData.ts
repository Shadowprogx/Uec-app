export type TaAccountId = '1' | '2' | '3' | '4';

export interface TaReadySectionFile {
  title: string;
  fileName: string;
  fileSize: string;
  topics: string;
}

export interface TaSection {
  id: string;
  name: string;
  group: string;
  day: string;
  time: string;
  location: string;
  qrSeed: string;
  readyFile: TaReadySectionFile;
}

export interface TaStudentGrade {
  quiz1: number;      // /10
  quiz2: number;      // /10
  attendance: number; // /10
  midterm: number;    // /20
  cw: number;         // /10
  hw: number;         // /10
  assignment: number; // /15
  practical: number;  // /15
  feedback: string;
}

export interface TaStudent {
  id: string;
  name: string;
}

export type TaFileCategory = 'Quiz' | 'Assignment' | 'Sheet' | 'Solution' | 'Private Note';
export type TaFileAudience = 'student' | 'private';

export interface TaUploadedFile {
  id: string;
  title: string;
  category: TaFileCategory;
  audience: TaFileAudience;
  targetSection: string;
  fileName: string;
  fileSize: string;
  uploadedAt: string;
  dueDate?: string;
}

export interface TaAssignmentSubmission {
  id: string;
  studentId: string;
  studentName: string;
  sectionName: string;
  assignmentTitle: string;
  fileName: string;
  fileSize: string;
  submittedAt: string;
  status: 'Pending' | 'Graded';
  score: number; // out of 15
  feedback: string;
  previewText: string;
}

export interface TaSubjectConfig {
  id: TaAccountId;
  courseCode: string;
  courseTitle: string;
  shortTitle: string;
  department: string;
  sections: TaSection[];
  students: TaStudent[];
  initialFiles: TaUploadedFile[];
  initialGrades: Record<string, TaStudentGrade>;
  initialSubmissions: TaAssignmentSubmission[];
}

export function computeTaStudentTotal(g: TaStudentGrade): number {
  return (
    g.quiz1 +
    g.quiz2 +
    g.attendance +
    g.midterm +
    g.cw +
    g.hw +
    g.assignment +
    g.practical
  );
}

export function scoreToLetter(total: number): string {
  if (total >= 93) return 'A+';
  if (total >= 89) return 'A';
  if (total >= 84) return 'A-';
  if (total >= 80) return 'B+';
  if (total >= 76) return 'B';
  if (total >= 72) return 'B-';
  if (total >= 68) return 'C+';
  if (total >= 64) return 'C';
  if (total >= 60) return 'C-';
  if (total >= 55) return 'D+';
  if (total >= 50) return 'D';
  return 'F';
}

function buildDefaultGrades(
  students: TaStudent[],
  offsets: number[]
): Record<string, TaStudentGrade> {
  const result: Record<string, TaStudentGrade> = {};
  students.forEach((st, idx) => {
    const o = offsets[idx % offsets.length];
    result[st.id] = {
      quiz1: Math.min(10, Math.max(5, 9 - (o % 3))),
      quiz2: Math.min(10, Math.max(5, 9 - ((o + 1) % 3))),
      attendance: Math.min(10, Math.max(6, 10 - (o % 2))),
      midterm: Math.min(20, Math.max(11, 18 - (o % 5))),
      cw: Math.min(10, Math.max(6, 9 - (o % 3))),
      hw: Math.min(10, Math.max(6, 9 - ((o + 1) % 3))),
      assignment: Math.min(15, Math.max(8, 14 - (o % 4))),
      practical: Math.min(15, Math.max(9, 14 - (o % 3))),
      feedback:
        o === 0
          ? 'Excellent problem-solving accuracy and clear steps.'
          : o === 1
          ? 'Consistent participation; review edge cases.'
          : 'Good progress, keep submitting sheets on time.',
    };
  });
  return result;
}

function buildSubmissions(
  courseCode: string,
  assignmentTitle: string,
  students: TaStudent[],
  sections: TaSection[],
  grades: Record<string, TaStudentGrade>,
  previewSamples: string[]
): TaAssignmentSubmission[] {
  return students.map((st, idx) => {
    const sec = sections[idx % sections.length];
    const isGraded = idx < 3;
    const cleanFirst = st.name.split(' ')[0];
    return {
      id: `sub-${courseCode}-${st.id}`,
      studentId: st.id,
      studentName: st.name,
      sectionName: sec.name,
      assignmentTitle,
      fileName: `${cleanFirst}_${courseCode}_Assignment.pdf`,
      fileSize: `${680 + idx * 45} KB`,
      submittedAt: idx < 5 ? `Today · ${9 + idx}:${15 + idx * 5} AM` : 'Yesterday · 08:40 PM',
      status: isGraded ? 'Graded' : 'Pending',
      score: grades[st.id]?.assignment ?? 13,
      feedback: isGraded ? 'Well-structured solution with clear steps.' : '',
      previewText: previewSamples[idx % previewSamples.length],
    };
  });
}

const MAT1_STUDENTS: TaStudent[] = [
  { id: 's1', name: 'Youssef Mohamed' },
  { id: 's2', name: 'Mariam Adel' },
  { id: 's3', name: 'Omar Khaled' },
  { id: 's4', name: 'Nourhan Tarek' },
  { id: 's5', name: 'Ziad Hassan' },
  { id: 's6', name: 'Salma Ibrahim' },
  { id: 's7', name: 'Karim Mostafa' },
  { id: 's8', name: 'Habiba Mahmoud' },
  { id: 's9', name: 'Seif Samir' },
  { id: 's10', name: 'Farida Sherif' },
];

const MAT1_SECTIONS: TaSection[] = [
  {
    id: 'mat1-s1',
    name: 'Section 1',
    group: 'Group C1',
    day: 'Sunday',
    time: '12:00 PM – 01:30 PM',
    location: 'Building A – Room (A104)',
    qrSeed: 'UEC-MAT111-SEC1-A104-SUN',
    readyFile: {
      title: 'Section 1 Ready Pack — Limits & Continuity',
      fileName: 'MAT111_Sec1_Ready_Notes.pdf',
      fileSize: '1.3 MB',
      topics: 'Epsilon-delta limits, one-sided continuity, and 12 solved tutorial exercises.',
    },
  },
  {
    id: 'mat1-s2',
    name: 'Section 2',
    group: 'Group C2',
    day: 'Monday',
    time: '12:00 PM – 02:00 PM',
    location: 'Building A – Room (A106)',
    qrSeed: 'UEC-MAT111-SEC2-A106-MON',
    readyFile: {
      title: 'Section 2 Ready Pack — Chain Rule & Implicit Differentiation',
      fileName: 'MAT111_Sec2_Ready_Notes.pdf',
      fileSize: '1.5 MB',
      topics: 'Higher-order derivatives, tangent lines, and worked exam-level problems.',
    },
  },
  {
    id: 'mat1-s3',
    name: 'Section 3',
    group: 'Group C3',
    day: 'Wednesday',
    time: '10:00 AM – 11:30 AM',
    location: 'Building C – Room (004)',
    qrSeed: 'UEC-MAT111-SEC3-C004-WED',
    readyFile: {
      title: 'Section 3 Ready Pack — Related Rates & Optimization',
      fileName: 'MAT111_Sec3_Ready_Notes.pdf',
      fileSize: '1.2 MB',
      topics: 'Step-by-step geometry rate equations and critical point tests.',
    },
  },
];

const MAT1_GRADES = buildDefaultGrades(MAT1_STUDENTS, [0, 0, 2, 1, 3, 0, 2, 1, 2, 0]);

const PHY_STUDENTS: TaStudent[] = [
  { id: 's1', name: 'Ahmed Hisham' },
  { id: 's2', name: 'Jana Wael' },
  { id: 's3', name: 'Mostafa Ashraf' },
  { id: 's4', name: 'Laila Amr' },
  { id: 's5', name: 'Yassin Magdy' },
  { id: 's6', name: 'Hana Sherif' },
  { id: 's7', name: 'Eyad Essam' },
  { id: 's8', name: 'Malak Nabil' },
  { id: 's9', name: 'Adham Fouad' },
  { id: 's10', name: 'Rana Hossam' },
];

const PHY_SECTIONS: TaSection[] = [
  {
    id: 'phy-s1',
    name: 'Lab Section 1',
    group: 'Group C1',
    day: 'Tuesday',
    time: '09:30 AM – 11:30 AM',
    location: 'Building A – Lab (A-221)',
    qrSeed: 'UEC-PHY211-LAB1-A221-TUE',
    readyFile: {
      title: 'Lab 1 Ready Manual — Electrostatic Field Mapping',
      fileName: 'PHY211_Lab1_Ready_Manual.pdf',
      fileSize: '1.8 MB',
      topics: 'Equipotential surface plotting, probe calibration, and error analysis.',
    },
  },
  {
    id: 'phy-s2',
    name: 'Lab Section 2',
    group: 'Group C2',
    day: 'Thursday',
    time: '12:00 PM – 02:00 PM',
    location: 'Building A – Lab (A-223)',
    qrSeed: 'UEC-PHY211-LAB2-A223-THU',
    readyFile: {
      title: 'Lab 2 Ready Manual — RC Circuits & Oscilloscope',
      fileName: 'PHY211_Lab2_Ready_Manual.pdf',
      fileSize: '2.0 MB',
      topics: 'Time constant tau measurement, charging/discharging curves, and lab report template.',
    },
  },
  {
    id: 'phy-s3',
    name: 'Tutorial Section 3',
    group: 'Group C3',
    day: 'Sunday',
    time: '02:00 PM – 03:30 PM',
    location: 'Building C – Room (003)',
    qrSeed: 'UEC-PHY211-TUT3-C003-SUN',
    readyFile: {
      title: 'Tutorial 3 Ready Pack — Gauss Law & Symmetry',
      fileName: 'PHY211_Tut3_Ready_Notes.pdf',
      fileSize: '1.1 MB',
      topics: 'Spherical, cylindrical, and planar Gaussian surfaces solved step by step.',
    },
  },
];

const PHY_GRADES = buildDefaultGrades(PHY_STUDENTS, [1, 0, 3, 0, 2, 0, 2, 0, 3, 1]);

const CIT_STUDENTS: TaStudent[] = [
  { id: 's1', name: 'Shady Waleed' },
  { id: 's2', name: 'Tarek Nasser' },
  { id: 's3', name: 'Dina Gamal' },
  { id: 's4', name: 'Kareem Alaa' },
  { id: 's5', name: 'Nada Atef' },
  { id: 's6', name: 'Badr El-Din Hazem' },
  { id: 's7', name: 'Menna Ayman' },
  { id: 's8', name: 'Ali Reda' },
  { id: 's9', name: 'Yara Osama' },
  { id: 's10', name: 'Mohamed Shawky' },
];

const CIT_SECTIONS: TaSection[] = [
  {
    id: 'cit-s1',
    name: 'Lab Section 1',
    group: 'Group C1',
    day: 'Sunday',
    time: '11:30 AM – 01:30 PM',
    location: 'Building A – Lab (A-224)',
    qrSeed: 'UEC-CIT014-LAB1-A224-SUN',
    readyFile: {
      title: 'Lab 1 Ready Pack — Control Flow & Loops in C',
      fileName: 'CIT014_Lab1_Ready_Guide.pdf',
      fileSize: '940 KB',
      topics: 'Nested loops, switch-case patterns, and dry-run tracing tables.',
    },
  },
  {
    id: 'cit-s2',
    name: 'Lab Section 2',
    group: 'Group C2',
    day: 'Monday',
    time: '09:00 AM – 11:00 AM',
    location: 'Building A – Lab (A-225)',
    qrSeed: 'UEC-CIT014-LAB2-A225-MON',
    readyFile: {
      title: 'Lab 2 Ready Pack — Pointers & Dynamic Memory',
      fileName: 'CIT014_Lab2_Ready_Guide.pdf',
      fileSize: '1.4 MB',
      topics: 'Pointer arithmetic, 2D array allocation with malloc, and swap-by-reference.',
    },
  },
  {
    id: 'cit-s3',
    name: 'Lab Section 3',
    group: 'Group C3',
    day: 'Wednesday',
    time: '01:00 PM – 03:00 PM',
    location: 'Building A – Lab (A-226)',
    qrSeed: 'UEC-CIT014-LAB3-A226-WED',
    readyFile: {
      title: 'Lab 3 Ready Pack — Structs & Recursion Labs',
      fileName: 'CIT014_Lab3_Ready_Guide.pdf',
      fileSize: '1.2 MB',
      topics: 'Typedef structs, array of records sorting, and recursive call stacks.',
    },
  },
];

const CIT_GRADES = buildDefaultGrades(CIT_STUDENTS, [0, 1, 1, 2, 0, 3, 1, 2, 0, 1]);

const MAT0_STUDENTS: TaStudent[] = [
  { id: 's1', name: 'Marwan Ehab' },
  { id: 's2', name: 'Roaa Yasser' },
  { id: 's3', name: 'Hazem Sameh' },
  { id: 's4', name: 'Maya Hany' },
  { id: 's5', name: 'Abdelrahman Adel' },
  { id: 's6', name: 'Logy Hatem' },
  { id: 's7', name: 'Fares Tamer' },
  { id: 's8', name: 'Nour Walid' },
  { id: 's9', name: 'Amr Hossam' },
  { id: 's10', name: 'Sama Karim' },
];

const MAT0_SECTIONS: TaSection[] = [
  {
    id: 'mat0-s1',
    name: 'Section 1',
    group: 'Group F1',
    day: 'Sunday',
    time: '09:00 AM – 10:30 AM',
    location: 'Building E – Room (E-102)',
    qrSeed: 'UEC-MAT001-SEC1-E102-SUN',
    readyFile: {
      title: 'Section 1 Ready Pack — Real Numbers & Inequalities',
      fileName: 'MAT001_Sec1_Ready_Notes.pdf',
      fileSize: '880 KB',
      topics: 'Interval notation, absolute value inequalities, and quadratic factoring.',
    },
  },
  {
    id: 'mat0-s2',
    name: 'Section 2',
    group: 'Group F2',
    day: 'Tuesday',
    time: '12:00 PM – 01:30 PM',
    location: 'Building E – Room (E-105)',
    qrSeed: 'UEC-MAT001-SEC2-E105-TUE',
    readyFile: {
      title: 'Section 2 Ready Pack — Functions & Graphing',
      fileName: 'MAT001_Sec2_Ready_Notes.pdf',
      fileSize: '1.0 MB',
      topics: 'Domain & range, inverse functions, exponential and logarithmic graphs.',
    },
  },
  {
    id: 'mat0-s3',
    name: 'Section 3',
    group: 'Group F3',
    day: 'Thursday',
    time: '10:00 AM – 11:30 AM',
    location: 'Building C – Room (005)',
    qrSeed: 'UEC-MAT001-SEC3-C005-THU',
    readyFile: {
      title: 'Section 3 Ready Pack — Trigonometry Foundations',
      fileName: 'MAT001_Sec3_Ready_Notes.pdf',
      fileSize: '950 KB',
      topics: 'Unit circle identities, radian conversions, and triangle laws.',
    },
  },
];

const MAT0_GRADES = buildDefaultGrades(MAT0_STUDENTS, [1, 0, 2, 0, 3, 1, 2, 0, 1, 1]);

export const TA_SUBJECTS: Record<TaAccountId, TaSubjectConfig> = {
  '1': {
    id: '1',
    courseCode: 'MAT111',
    courseTitle: 'Mathematics I',
    shortTitle: 'Math I',
    department: 'Basic Sciences & Engineering',
    sections: MAT1_SECTIONS,
    students: MAT1_STUDENTS,
    initialFiles: [
      {
        id: 'f-mat-1',
        title: 'Quiz 1 — Limits & Continuity',
        category: 'Quiz',
        audience: 'student',
        targetSection: 'Section 1',
        fileName: 'MAT111_Quiz1_Practice.pdf',
        fileSize: '640 KB',
        uploadedAt: 'Today · 09:30 AM',
      },
      {
        id: 'f-mat-2',
        title: 'Assignment 2 — Derivatives Sheet',
        category: 'Assignment',
        audience: 'student',
        targetSection: 'Section 2',
        fileName: 'MAT111_Assignment2.pdf',
        fileSize: '1.1 MB',
        uploadedAt: 'Yesterday · 02:15 PM',
        dueDate: 'Nov 21 · 23:59',
      },
      {
        id: 'f-mat-3',
        title: 'TA Solution Key — Section 1 Problems',
        category: 'Private Note',
        audience: 'private',
        targetSection: 'Section 1',
        fileName: 'TA_Private_Sec1_Answers.pdf',
        fileSize: '420 KB',
        uploadedAt: 'Yesterday · 11:00 AM',
      },
    ],
    initialGrades: MAT1_GRADES,
    initialSubmissions: buildSubmissions(
      'MAT111',
      'Assignment 2 — Derivatives Sheet',
      MAT1_STUDENTS,
      MAT1_SECTIONS,
      MAT1_GRADES,
      [
        'Q1: lim(x->2) (x^2 - 4)/(x - 2) = 4. Q2: f\'(x) = 6x^2 + cos(x) using chain rule.',
        'Q1: Solved using L\'Hopital & factorization. Q2: Implicit dy/dx = -(2x + y)/(x + 3y^2).',
        'Q1: Tangent slope m = 5 at x = 1, line y = 5x - 2. Q3: Complete critical points table included.',
      ]
    ),
  },
  '2': {
    id: '2',
    courseCode: 'PHY211',
    courseTitle: 'Physics II',
    shortTitle: 'Physics II',
    department: 'Applied Physics Lab',
    sections: PHY_SECTIONS,
    students: PHY_STUDENTS,
    initialFiles: [
      {
        id: 'f-phy-1',
        title: 'Assignment 1 — Gauss Law Lab Report',
        category: 'Assignment',
        audience: 'student',
        targetSection: 'Lab Section 1',
        fileName: 'PHY211_Lab_Assignment1.pdf',
        fileSize: '890 KB',
        uploadedAt: 'Today · 10:15 AM',
        dueDate: 'Nov 22 · 23:59',
      },
      {
        id: 'f-phy-2',
        title: 'TA Lab Setup Checklist (Private)',
        category: 'Private Note',
        audience: 'private',
        targetSection: 'Lab Section 2',
        fileName: 'PHY211_TA_Oscilloscope_Guide.pdf',
        fileSize: '390 KB',
        uploadedAt: 'Yesterday · 03:00 PM',
      },
    ],
    initialGrades: PHY_GRADES,
    initialSubmissions: buildSubmissions(
      'PHY211',
      'Assignment 1 — Gauss Law Lab Report',
      PHY_STUDENTS,
      PHY_SECTIONS,
      PHY_GRADES,
      [
        'Experiment Data: R = 10k Ohm, C = 470 uF -> Measured tau = 4.68 s (0.4% error).',
        'Electric flux calculation through concentric spherical Gaussian surface: Phi = q_enc / eps0.',
        'Lab graphs plotted for V(t) vs t with uncertainty bars and linear regression slope.',
      ]
    ),
  },
  '3': {
    id: '3',
    courseCode: 'CIT014',
    courseTitle: 'Structure Programming',
    shortTitle: 'Programming',
    department: 'Faculty of CS & IT',
    sections: CIT_SECTIONS,
    students: CIT_STUDENTS,
    initialFiles: [
      {
        id: 'f-cit-1',
        title: 'Assignment 3 — Pointers & Matrix Transpose',
        category: 'Assignment',
        audience: 'student',
        targetSection: 'Lab Section 2',
        fileName: 'CIT014_Pointers_Task3.pdf',
        fileSize: '780 KB',
        uploadedAt: 'Today · 08:45 AM',
        dueDate: 'Nov 19 · 23:59',
      },
      {
        id: 'f-cit-2',
        title: 'TA Grading Rubric & Test Cases (Private)',
        category: 'Private Note',
        audience: 'private',
        targetSection: 'Lab Section 2',
        fileName: 'CIT014_Lab2_Grading_Cases.txt',
        fileSize: '45 KB',
        uploadedAt: 'Yesterday · 04:00 PM',
      },
    ],
    initialGrades: CIT_GRADES,
    initialSubmissions: buildSubmissions(
      'CIT014',
      'Assignment 3 — Pointers & Matrix Transpose',
      CIT_STUDENTS,
      CIT_SECTIONS,
      CIT_GRADES,
      [
        'void transpose(int *mat, int n) { /* In-place swap via *(mat + i*n + j) pointer arithmetic */ }',
        'Includes spiral traversal loop + dynamic allocation free() cleanup with zero memory leaks.',
        'All 5 test matrices passed gcc -Wall -Wextra with expected O(n^2) time complexity.',
      ]
    ),
  },
  '4': {
    id: '4',
    courseCode: 'MAT001',
    courseTitle: 'Math 0',
    shortTitle: 'Math 0',
    department: 'Foundation Mathematics',
    sections: MAT0_SECTIONS,
    students: MAT0_STUDENTS,
    initialFiles: [
      {
        id: 'f-mat0-1',
        title: 'Assignment 1 — Quadratics & Inequalities',
        category: 'Assignment',
        audience: 'student',
        targetSection: 'Section 1',
        fileName: 'MAT001_Assignment1.pdf',
        fileSize: '560 KB',
        uploadedAt: 'Today · 11:00 AM',
        dueDate: 'Nov 20 · 23:59',
      },
      {
        id: 'f-mat0-2',
        title: 'TA Board Examples & Extra Proofs (Private)',
        category: 'Private Note',
        audience: 'private',
        targetSection: 'Section 1',
        fileName: 'MAT001_TA_Board_Prep.pdf',
        fileSize: '310 KB',
        uploadedAt: 'Yesterday · 01:20 PM',
      },
    ],
    initialGrades: MAT0_GRADES,
    initialSubmissions: buildSubmissions(
      'MAT001',
      'Assignment 1 — Quadratics & Inequalities',
      MAT0_STUDENTS,
      MAT0_SECTIONS,
      MAT0_GRADES,
      [
        'Solved |2x - 5| <= 9 -> -2 <= x <= 7, Interval notation [-2, 7] verified on number line.',
        'Factored 3x^2 - 11x - 4 = (3x + 1)(x - 4) and sketched vertex at (11/6, -169/12).',
        'Domain of f(x) = sqrt(x - 3)/(x - 5) is [3, 5) U (5, +inf). All 8 exercises attached.',
      ]
    ),
  },
};

export function isTaId(id: string): id is TaAccountId {
  return id === '1' || id === '2' || id === '3' || id === '4';
}
