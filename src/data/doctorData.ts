import { TA_SUBJECTS, TaStudent } from './taData';

export type DoctorAccountId = '11' | '12' | '13' | '14';

export interface DoctorLecture {
  id: string;
  number: string;
  title: string;
  day: string;
  time: string;
  hall: string;
  qrSeed: string;
  summary: string;
  keyPoints: string[];
}

export interface DoctorSectionExplanation {
  id: string;
  sectionName: string;
  topicTitle: string;
  week: string;
  summary: string;
  fileName: string;
  fileSize: string;
}

export type DoctorFileCategory =
  | 'Assignment'
  | 'Lecture Slides'
  | 'Section Explanation'
  | 'Quiz'
  | 'Sheet';

export interface DoctorPublishedFile {
  id: string;
  title: string;
  category: DoctorFileCategory;
  targetGroup: string;
  fileName: string;
  fileSize: string;
  uploadedAt: string;
  dueDate?: string;
}

export interface DoctorCourseConfig {
  id: DoctorAccountId;
  doctorName: string;
  office: string;
  courseCode: string;
  courseTitle: string;
  shortTitle: string;
  department: string;
  lectures: DoctorLecture[];
  sectionExplanations: DoctorSectionExplanation[];
  students: TaStudent[];
  initialFiles: DoctorPublishedFile[];
}

export const DOCTOR_COURSES: Record<DoctorAccountId, DoctorCourseConfig> = {
  '11': {
    id: '11',
    doctorName: 'Dr. Hisham El-Masry',
    office: 'Building A · Office A-302',
    courseCode: 'MAT111',
    courseTitle: 'Mathematics I',
    shortTitle: 'Math I',
    department: 'Basic Sciences & Engineering',
    students: TA_SUBJECTS['1'].students,
    lectures: [
      {
        id: 'doc-mat1-l1',
        number: 'Lecture 1',
        title: 'Limits, Continuity & Squeeze Theorem',
        day: 'Sunday',
        time: '10:00 AM – 11:30 AM',
        hall: 'Main Hall H1',
        qrSeed: 'UEC-DR-MAT111-LEC1-H1',
        summary:
          'Formal epsilon-delta definition of limits, trigonometric limits, and removable vs. jump discontinuities.',
        keyPoints: [
          'Two-sided vs. one-sided limit existence criteria',
          'Standard trig limits: sin(x)/x and (1 - cos(x))/x',
          'Intermediate Value Theorem (IVT) root existence proof',
        ],
      },
      {
        id: 'doc-mat1-l2',
        number: 'Lecture 2',
        title: 'Derivatives, Chain Rule & Implicit Functions',
        day: 'Tuesday',
        time: '10:00 AM – 11:30 AM',
        hall: 'Main Hall H1',
        qrSeed: 'UEC-DR-MAT111-LEC2-H1',
        summary:
          'Differentiation rules from first principles, composite functions, implicit differentiation, and logarithmic derivatives.',
        keyPoints: [
          'Product, quotient, and generalized chain rule',
          'Tangent and normal line equations on implicit curves',
          'Higher-order derivatives of parametric equations',
        ],
      },
      {
        id: 'doc-mat1-l3',
        number: 'Lecture 3',
        title: 'Related Rates & Extreme Values',
        day: 'Thursday',
        time: '12:00 PM – 01:30 PM',
        hall: 'Auditorium B2',
        qrSeed: 'UEC-DR-MAT111-LEC3-B2',
        summary:
          'Time-rate geometric models, Fermat theorem, critical points, and First & Second Derivative optimization tests.',
        keyPoints: [
          'Setting up geometric constraints before differentiating',
          'Absolute extrema on closed intervals [a, b]',
          'Concavity, inflection points, and curve sketching',
        ],
      },
    ],
    sectionExplanations: [
      {
        id: 'doc-mat1-sec1',
        sectionName: 'Section 1',
        topicTitle: 'Solved Limit & Continuity Sheet',
        week: 'Week 2',
        summary:
          'Walkthrough of 12 indeterminate forms (0/0, inf/inf) with conjugates and piecewise continuity examples.',
        fileName: 'MAT111_Sec1_Explanation.pdf',
        fileSize: '1.4 MB',
      },
      {
        id: 'doc-mat1-sec2',
        sectionName: 'Section 2',
        topicTitle: 'Chain Rule & Implicit Differentiation Guide',
        week: 'Week 3',
        summary:
          'Annotated step-by-step derivations for nested trigonometric and exponential functions.',
        fileName: 'MAT111_Sec2_Explanation.pdf',
        fileSize: '1.6 MB',
      },
      {
        id: 'doc-mat1-sec3',
        sectionName: 'Section 3',
        topicTitle: 'Optimization & Related Rates Workshop',
        week: 'Week 4',
        summary:
          'Full worked solutions for cone filling rates, ladder sliding, and minimum surface area cylinders.',
        fileName: 'MAT111_Sec3_Explanation.pdf',
        fileSize: '1.3 MB',
      },
    ],
    initialFiles: [
      {
        id: 'df-mat-1',
        title: 'Lecture 2 Slides — Chain Rule & Implicit',
        category: 'Lecture Slides',
        targetGroup: 'All Students',
        fileName: 'MAT111_Lec2_Slides.pdf',
        fileSize: '2.4 MB',
        uploadedAt: 'Today · 09:15 AM',
      },
      {
        id: 'df-mat-2',
        title: 'Assignment 3 — Related Rates Problem Set',
        category: 'Assignment',
        targetGroup: 'All Students',
        fileName: 'MAT111_Assignment3.pdf',
        fileSize: '920 KB',
        uploadedAt: 'Yesterday · 04:20 PM',
        dueDate: 'Nov 24 · 23:59',
      },
    ],
  },
  '12': {
    id: '12',
    doctorName: 'Dr. Nadia Mansour',
    office: 'Building A · Office A-214',
    courseCode: 'PHY211',
    courseTitle: 'Physics II',
    shortTitle: 'Physics II',
    department: 'Applied Physics & Engineering',
    students: TA_SUBJECTS['2'].students,
    lectures: [
      {
        id: 'doc-phy-l1',
        number: 'Lecture 1',
        title: 'Coulomb Law & Continuous Charge Distributions',
        day: 'Sunday',
        time: '12:00 PM – 01:30 PM',
        hall: 'Science Hall S1',
        qrSeed: 'UEC-DR-PHY211-LEC1-S1',
        summary:
          'Superposition principle for electrostatic forces and electric field integration over rods, rings, and disks.',
        keyPoints: [
          'Vector decomposition of electric field E',
          'Linear, surface, and volume charge densities',
          'Electric dipole torque and potential energy in uniform E',
        ],
      },
      {
        id: 'doc-phy-l2',
        number: 'Lecture 2',
        title: 'Gauss Law & Electrostatic Potential',
        day: 'Tuesday',
        time: '12:00 PM – 01:30 PM',
        hall: 'Science Hall S1',
        qrSeed: 'UEC-DR-PHY211-LEC2-S1',
        summary:
          'Electric flux through closed Gaussian surfaces and symmetry derivations for conducting vs. insulating shells.',
        keyPoints: [
          'Choosing spherical, cylindrical, or pillbox Gaussian surfaces',
          'Equipotential surfaces and relation E = -grad(V)',
          'Electrostatic shielding inside conductors',
        ],
      },
      {
        id: 'doc-phy-l3',
        number: 'Lecture 3',
        title: 'Capacitance, Dielectrics & RC Circuits',
        day: 'Thursday',
        time: '10:00 AM – 11:30 AM',
        hall: 'Main Hall H2',
        qrSeed: 'UEC-DR-PHY211-LEC3-H2',
        summary:
          'Energy stored in electric fields, dielectric breakdown, and transient charging/discharging in RC networks.',
        keyPoints: [
          'Series & parallel capacitor network reductions',
          'Dielectric constant kappa effect on C, V, and U',
          'RC time constant tau = RC differential equations',
        ],
      },
    ],
    sectionExplanations: [
      {
        id: 'doc-phy-sec1',
        sectionName: 'Section 1',
        topicTitle: 'Electrostatic Field Mapping Tutorial',
        week: 'Week 2',
        summary:
          'Solved charge-ring and charged-rod integrals with axis symmetry checks.',
        fileName: 'PHY211_Sec1_Explanation.pdf',
        fileSize: '1.7 MB',
      },
      {
        id: 'doc-phy-sec2',
        sectionName: 'Section 2',
        topicTitle: 'Gauss Law Multi-Shell Problems',
        week: 'Week 3',
        summary:
          'Step-by-step flux analysis for concentric spheres and coaxial cables.',
        fileName: 'PHY211_Sec2_Explanation.pdf',
        fileSize: '1.5 MB',
      },
      {
        id: 'doc-phy-sec3',
        sectionName: 'Section 3',
        topicTitle: 'RC Transient & Oscilloscope Sheet',
        week: 'Week 4',
        summary:
          'Worked circuit timing waveforms and energy dissipation calculations.',
        fileName: 'PHY211_Sec3_Explanation.pdf',
        fileSize: '1.9 MB',
      },
    ],
    initialFiles: [
      {
        id: 'df-phy-1',
        title: 'Lecture 2 Slides — Gauss Law & Potential',
        category: 'Lecture Slides',
        targetGroup: 'All Students',
        fileName: 'PHY211_Lec2_GaussLaw.pdf',
        fileSize: '3.1 MB',
        uploadedAt: 'Today · 10:30 AM',
      },
      {
        id: 'df-phy-2',
        title: 'Assignment 2 — Dielectrics & RC Circuits',
        category: 'Assignment',
        targetGroup: 'All Students',
        fileName: 'PHY211_Assignment2.pdf',
        fileSize: '840 KB',
        uploadedAt: 'Yesterday · 01:40 PM',
        dueDate: 'Nov 25 · 23:59',
      },
    ],
  },
  '13': {
    id: '13',
    doctorName: 'Dr. Tarek El-Shenawy',
    office: 'Building C · Office C-208',
    courseCode: 'CIT014',
    courseTitle: 'Structure Programming',
    shortTitle: 'Programming',
    department: 'Faculty of Computer Science & IT',
    students: TA_SUBJECTS['3'].students,
    lectures: [
      {
        id: 'doc-cit-l1',
        number: 'Lecture 1',
        title: 'Functions, Scope & Memory Stack Frames',
        day: 'Sunday',
        time: '09:30 AM – 11:00 AM',
        hall: 'CS Auditorium C1',
        qrSeed: 'UEC-DR-CIT014-LEC1-C1',
        summary:
          'Call-by-value vs. call-by-reference in C, stack activation records, and recursive base-case design.',
        keyPoints: [
          'Function prototypes and header modularization',
          'Static vs. automatic local variables in memory',
          'Tracing recursive call trees accurately',
        ],
      },
      {
        id: 'doc-cit-l2',
        number: 'Lecture 2',
        title: 'Pointers, Strings & Dynamic Arrays',
        day: 'Monday',
        time: '11:30 AM – 01:00 PM',
        hall: 'CS Auditorium C1',
        qrSeed: 'UEC-DR-CIT014-LEC2-C1',
        summary:
          'Pointer arithmetic, null-terminated C strings, and heap allocation using malloc, calloc, and free.',
        keyPoints: [
          'Relationship between arrays and pointer offsets',
          'Avoiding dangling pointers and memory leaks',
          'Building 2D jagged matrices on the heap',
        ],
      },
      {
        id: 'doc-cit-l3',
        number: 'Lecture 3',
        title: 'Structs, Unions & Binary File I/O',
        day: 'Wednesday',
        time: '10:00 AM – 11:30 AM',
        hall: 'Main Hall H3',
        qrSeed: 'UEC-DR-CIT014-LEC3-H3',
        summary:
          'Custom composite records with typedef struct, arrow operator access, and persistent fread/fwrite streams.',
        keyPoints: [
          'Struct memory alignment and sizeof padding',
          'Passing struct pointers cleanly to helper functions',
          'Sequential vs. random-access fseek file records',
        ],
      },
    ],
    sectionExplanations: [
      {
        id: 'doc-cit-sec1',
        sectionName: 'Lab Section 1',
        topicTitle: 'Control Flow & Tracing Loops in C',
        week: 'Week 2',
        summary:
          'Annotated dry-run tables for nested loops, pattern printing, and modular helper functions.',
        fileName: 'CIT014_Sec1_Explanation.pdf',
        fileSize: '1.1 MB',
      },
      {
        id: 'doc-cit-sec2',
        sectionName: 'Lab Section 2',
        topicTitle: 'Pointer Arithmetic & Heap Allocation Walkthrough',
        week: 'Week 3',
        summary:
          'Memory diagrams explaining *ptr++, double pointers, and dynamic matrix transposition.',
        fileName: 'CIT014_Sec2_Explanation.pdf',
        fileSize: '1.5 MB',
      },
      {
        id: 'doc-cit-sec3',
        sectionName: 'Lab Section 3',
        topicTitle: 'Array of Structs & File Persistence Guide',
        week: 'Week 4',
        summary:
          'Complete C source examples for sorting student structs and saving records to binary files.',
        fileName: 'CIT014_Sec3_Explanation.pdf',
        fileSize: '1.2 MB',
      },
    ],
    initialFiles: [
      {
        id: 'df-cit-1',
        title: 'Lecture 2 Slides — Pointers & Dynamic Memory',
        category: 'Lecture Slides',
        targetGroup: 'All Students',
        fileName: 'CIT014_Lec2_Pointers.pdf',
        fileSize: '2.1 MB',
        uploadedAt: 'Today · 08:50 AM',
      },
      {
        id: 'df-cit-2',
        title: 'Assignment 3 — Dynamic Student Records in C',
        category: 'Assignment',
        targetGroup: 'All Students',
        fileName: 'CIT014_Assignment3_Specs.pdf',
        fileSize: '760 KB',
        uploadedAt: 'Yesterday · 05:10 PM',
        dueDate: 'Nov 23 · 23:59',
      },
    ],
  },
  '14': {
    id: '14',
    doctorName: 'Dr. Karim Fawzy',
    office: 'Building E · Office E-201',
    courseCode: 'MAT001',
    courseTitle: 'Math 0',
    shortTitle: 'Math 0',
    department: 'Foundation Mathematics',
    students: TA_SUBJECTS['4'].students,
    lectures: [
      {
        id: 'doc-mat0-l1',
        number: 'Lecture 1',
        title: 'Real Numbers, Intervals & Inequalities',
        day: 'Sunday',
        time: '08:30 AM – 10:00 AM',
        hall: 'Foundation Hall E1',
        qrSeed: 'UEC-DR-MAT001-LEC1-E1',
        summary:
          'Number system classification, linear/quadratic inequalities, and absolute value distance intervals.',
        keyPoints: [
          'Union and intersection of open/closed intervals',
          'Sign chart method for rational inequalities',
          'Solving |ax + b| <= c and |ax + b| > c',
        ],
      },
      {
        id: 'doc-mat0-l2',
        number: 'Lecture 2',
        title: 'Functions, Transformations & Inverses',
        day: 'Tuesday',
        time: '10:00 AM – 11:30 AM',
        hall: 'Foundation Hall E1',
        qrSeed: 'UEC-DR-MAT001-LEC2-E1',
        summary:
          'Domain/range restrictions, function composition, horizontal line test, and inverse algebra.',
        keyPoints: [
          'Square root and denominator domain rules',
          'Vertical/horizontal shifts and reflections',
          'Verifying f(f^-1(x)) = x on restricted domains',
        ],
      },
      {
        id: 'doc-mat0-l3',
        number: 'Lecture 3',
        title: 'Exponentials, Logarithms & Trigonometry',
        day: 'Thursday',
        time: '09:00 AM – 10:30 AM',
        hall: 'Main Hall H4',
        qrSeed: 'UEC-DR-MAT001-LEC3-H4',
        summary:
          'Logarithmic laws, exponential equations, unit circle angles, and fundamental trig identities.',
        keyPoints: [
          'Change-of-base formula and ln equations',
          'Degree-to-radian conversions and special triangles',
          'Pythagorean and double-angle identities',
        ],
      },
    ],
    sectionExplanations: [
      {
        id: 'doc-mat0-sec1',
        sectionName: 'Section 1',
        topicTitle: 'Inequality Sign Charts & Absolute Value Notes',
        week: 'Week 2',
        summary:
          'Step-by-step solved problems covering rational and double-inequality intervals.',
        fileName: 'MAT001_Sec1_Explanation.pdf',
        fileSize: '980 KB',
      },
      {
        id: 'doc-mat0-sec2',
        sectionName: 'Section 2',
        topicTitle: 'Domain, Composition & Inverse Functions Pack',
        week: 'Week 3',
        summary:
          'Visual graphing notes and algebraic inverse proofs for rational and radical functions.',
        fileName: 'MAT001_Sec2_Explanation.pdf',
        fileSize: '1.1 MB',
      },
      {
        id: 'doc-mat0-sec3',
        sectionName: 'Section 3',
        topicTitle: 'Unit Circle & Trig Identities Sheet',
        week: 'Week 4',
        summary:
          'Reference formula sheet plus 15 worked trigonometric simplification exercises.',
        fileName: 'MAT001_Sec3_Explanation.pdf',
        fileSize: '1.0 MB',
      },
    ],
    initialFiles: [
      {
        id: 'df-mat0-1',
        title: 'Lecture 2 Slides — Functions & Inverses',
        category: 'Lecture Slides',
        targetGroup: 'All Students',
        fileName: 'MAT001_Lec2_Functions.pdf',
        fileSize: '1.8 MB',
        uploadedAt: 'Today · 09:00 AM',
      },
      {
        id: 'df-mat0-2',
        title: 'Assignment 2 — Logarithms & Trig Drill',
        category: 'Assignment',
        targetGroup: 'All Students',
        fileName: 'MAT001_Assignment2.pdf',
        fileSize: '650 KB',
        uploadedAt: 'Yesterday · 02:30 PM',
        dueDate: 'Nov 22 · 23:59',
      },
    ],
  },
};

export function resolveDoctorId(
  universityId: string,
  role?: string
): DoctorAccountId | null {
  if (universityId === '0') {
    return '11';
  }
  if (
    universityId === '11' ||
    universityId === '12' ||
    universityId === '13' ||
    universityId === '14'
  ) {
    return universityId;
  }
  if (universityId === '10' || universityId === '100') {
    return '11';
  }
  if (role === 'Professor') {
    if (universityId === '1') return '11';
    if (universityId === '2') return '12';
    if (universityId === '3') return '13';
    if (universityId === '4') return '14';
    if (universityId === '477') return '11';
  }
  return null;
}
