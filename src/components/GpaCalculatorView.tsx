import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  ChevronDown,
  ChevronUp,
  GraduationCap,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export type LetterGrade =
  | 'A+'
  | 'A'
  | 'A-'
  | 'B+'
  | 'B'
  | 'B-'
  | 'C+'
  | 'C'
  | 'C-'
  | 'D+'
  | 'D'
  | 'F';

export interface CourseScoreBreakdown {
  quiz: number;       // /10
  attendance: number; // /10
  midterm: number;    // /20
  cw: number;         // /10
  hw: number;         // /10 (Assignments & Submissions)
  finalExam: number;  // /40
}

export interface GpaCourseRow {
  id: string;
  code: string;
  title: string;
  doctorName: string;
  taName?: string;
  grade: LetterGrade;
  scores: CourseScoreBreakdown;
  feedback?: string;
}

interface ScoreFieldConfig {
  key: keyof CourseScoreBreakdown;
  label: string;
  source: string;
  max: number;
}

const SCORE_FIELDS: ScoreFieldConfig[] = [
  { key: 'quiz', label: 'Quizzes', source: 'TA', max: 10 },
  { key: 'hw', label: 'Assignments', source: 'TA', max: 10 },
  { key: 'cw', label: 'Classwork (CW)', source: 'TA', max: 10 },
  { key: 'attendance', label: 'Attendance', source: 'Dr. & TA', max: 10 },
  { key: 'midterm', label: 'Midterm Exam', source: 'Doctor', max: 20 },
  { key: 'finalExam', label: 'Final Exam', source: 'Doctor', max: 40 },
];

export const GRADE_POINTS: Record<LetterGrade, number> = {
  'A+': 4.0,
  A: 4.0,
  'A-': 3.7,
  'B+': 3.3,
  B: 3.0,
  'B-': 2.7,
  'C+': 2.3,
  C: 2.0,
  'C-': 1.7,
  'D+': 1.3,
  D: 1.0,
  F: 0.0,
};

export function computeTotalScore(scores: CourseScoreBreakdown): number {
  return (
    scores.quiz +
    scores.attendance +
    scores.midterm +
    scores.cw +
    scores.hw +
    scores.finalExam
  );
}

export function scoreToLetterGrade(total: number): LetterGrade {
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

export const INITIAL_GPA_COURSES: GpaCourseRow[] = [
  {
    id: 'gpa-1',
    code: 'CIT014',
    title: 'Structure Programming',
    doctorName: 'Dr. Ashraf Deraz',
    taName: 'Eng. Ehab Ashraf',
    grade: 'A',
    scores: { quiz: 9, attendance: 10, midterm: 18, cw: 9, hw: 9, finalExam: 36 },
    feedback: 'Excellent problem-solving accuracy and clean C implementations.',
  },
  {
    id: 'gpa-2',
    code: 'MAT111',
    title: 'Mathematics I',
    doctorName: 'Dr. Hany Nasry',
    taName: 'Eng. Menna Matter',
    grade: 'A-',
    scores: { quiz: 8, attendance: 10, midterm: 17, cw: 9, hw: 9, finalExam: 34 },
    feedback: 'Strong analytical steps on derivatives and optimization sheets.',
  },
  {
    id: 'gpa-3',
    code: 'PHY211',
    title: 'Physics II',
    doctorName: 'Dr. Osama Mohamed',
    taName: 'Eng. Mahmoud Khaled',
    grade: 'B+',
    scores: { quiz: 8, attendance: 9, midterm: 16, cw: 8, hw: 8, finalExam: 33 },
    feedback: 'Consistent lab measurements and clear RC circuit reports.',
  },
  {
    id: 'gpa-5',
    code: 'UC1',
    title: 'Critical Thinking',
    doctorName: 'Dr. Marwa Mostafa',
    grade: 'A-',
    scores: { quiz: 9, attendance: 9, midterm: 17, cw: 8, hw: 9, finalExam: 34 },
    feedback: 'Well-structured arguments and insightful seminar participation.',
  },
  {
    id: 'gpa-6',
    code: 'UC2',
    title: 'Climate Change',
    doctorName: 'Dr. Nehal Fawzy',
    taName: 'Eng. Menna Matter',
    grade: 'B+',
    scores: { quiz: 8, attendance: 9, midterm: 15, cw: 8, hw: 8, finalExam: 33 },
    feedback: 'Solid campus sustainability analysis and timely submissions.',
  },
];

export function computeSemesterStats(courses: GpaCourseRow[]) {
  const totalPoints = courses.reduce((sum, c) => sum + GRADE_POINTS[c.grade], 0);
  const gpa = courses.length > 0 ? totalPoints / courses.length : 0;
  const avgScore =
    courses.length > 0
      ? courses.reduce((sum, c) => sum + computeTotalScore(c.scores), 0) / courses.length
      : 0;
  return { totalPoints, gpa, avgScore };
}

function getStandingLabel(gpa: number): string {
  if (gpa >= 3.7) return "Dean's Honors";
  if (gpa >= 3.3) return 'Very Good';
  if (gpa >= 2.7) return 'Good Standing';
  if (gpa >= 2.0) return 'Satisfactory';
  return 'Academic Warning';
}

interface GpaCalculatorViewProps {
  courses: GpaCourseRow[];
  onBack: () => void;
}

export function GpaCalculatorView({ courses, onBack }: GpaCalculatorViewProps) {
  const { isDark } = useTheme();
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  const { totalPoints, gpa, avgScore } = useMemo(
    () => computeSemesterStats(courses),
    [courses]
  );

  const toggleCourseCollapsed = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Top Bar */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight truncate">
              GPA &amp; Grades
            </h1>
            <p className="text-[11px] font-sans font-semibold text-[var(--text-accent-muted)]">
              Semester 1
            </p>
          </div>
        </div>
      </div>

      <div className="px-5 space-y-4">
        {/* Official GPA Summary Hero Card */}
        <section
          aria-label="Official Semester GPA"
          className="rounded-[22px] p-4 space-y-3.5"
          style={{
            background: isDark
              ? 'linear-gradient(145deg, rgba(35, 43, 102, 0.94) 0%, rgba(54, 34, 96, 0.94) 100%)'
              : 'var(--bg-card)',
            border: isDark
              ? '1px solid rgba(245, 226, 172, 0.28)'
              : '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-sans font-bold tracking-[0.07em] uppercase text-[var(--text-accent-muted)] flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-[var(--text-accent)]" />
                <span>Cumulative GPA</span>
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-serif font-extrabold text-[34px] leading-none text-[var(--text-primary)] tabular-nums">
                  {gpa.toFixed(2)}
                </span>
                <span className="text-[12.5px] font-sans font-semibold text-[var(--text-secondary)]">
                  / 4.00
                </span>
              </div>
            </div>

            <span
              className="px-3 py-1 rounded-full text-[11px] font-sans font-semibold shrink-0"
              style={{
                backgroundColor: 'var(--status-bg)',
                border: '1px solid var(--status-border)',
                color: 'var(--status-text)',
              }}
            >
              {getStandingLabel(gpa)}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div
              className="rounded-[12px] px-2.5 py-2"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-color)',
              }}
            >
              <p className="text-[10px] font-sans text-[var(--text-secondary)]">Courses</p>
              <p className="text-[14px] font-sans font-bold text-[var(--text-primary)] tabular-nums">
                {courses.length}
              </p>
            </div>
            <div
              className="rounded-[12px] px-2.5 py-2"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-color)',
              }}
            >
              <p className="text-[10px] font-sans text-[var(--text-secondary)]">Avg Score</p>
              <p className="text-[14px] font-sans font-bold text-[var(--text-primary)] tabular-nums">
                {avgScore.toFixed(1)}%
              </p>
            </div>
            <div
              className="rounded-[12px] px-2.5 py-2"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-color)',
              }}
            >
              <p className="text-[10px] font-sans text-[var(--text-secondary)]">Points</p>
              <p className="text-[14px] font-sans font-bold text-[var(--text-accent)] tabular-nums">
                {totalPoints.toFixed(1)}
              </p>
            </div>
          </div>
        </section>

        {/* Recorded Courses Section Heading */}
        <div className="flex items-center justify-between">
          <h2 className="text-[12px] font-sans font-bold uppercase tracking-[0.06em] text-[var(--text-accent-muted)] flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-[var(--text-accent)]" />
            <span>Official Course Grades</span>
          </h2>
          <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
            Semester 1
          </span>
        </div>

        {/* All Course Official Grade Cards */}
        <div className="space-y-3.5">
          {courses.map((course, idx) => {
            const isAccent = idx % 2 === 1;
            const pts = GRADE_POINTS[course.grade];
            const totalScore = computeTotalScore(course.scores);
            const isCollapsed = !!collapsedIds[course.id];
            const cardBorder = isAccent
              ? 'var(--border-accent-card)'
              : 'var(--border-color)';

            return (
              <div
                key={course.id}
                className="rounded-[18px] p-4 space-y-3"
                style={{
                  backgroundColor: isAccent ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                  border: `1px solid ${cardBorder}`,
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                {/* Course Top Row */}
                <button
                  type="button"
                  onClick={() => toggleCourseCollapsed(course.id)}
                  className="w-full text-left flex items-start justify-between gap-2.5 cursor-pointer"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="px-2 py-0.5 rounded-[7px] text-[10.5px] font-sans font-bold shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-subcard)',
                          border: `1px solid ${cardBorder}`,
                          color: 'var(--text-accent)',
                        }}
                      >
                        {course.code}
                      </span>
                      <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums">
                        {totalScore} / 100 • {pts.toFixed(1)} pts
                      </span>
                    </div>

                    <h3 className="text-[14.5px] font-sans font-bold text-[var(--text-primary)] leading-snug">
                      {course.title}
                    </h3>

                    <p className="text-[11px] font-sans text-[var(--text-secondary)] leading-snug">
                      {course.doctorName}
                      {course.taName ? ` • ${course.taName}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className="min-w-[40px] h-[34px] px-2.5 rounded-[10px] inline-flex items-center justify-center text-[13px] font-sans font-extrabold tabular-nums"
                      style={{
                        backgroundColor: 'var(--pill-active-bg)',
                        color: 'var(--pill-active-text)',
                      }}
                    >
                      {course.grade}
                    </span>
                    <span className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)]">
                      {isCollapsed ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronUp className="w-4 h-4" />
                      )}
                    </span>
                  </div>
                </button>

                {/* Total Course Progress Bar */}
                <div
                  className="h-1.5 w-full rounded-full overflow-hidden"
                  style={{ backgroundColor: 'var(--bg-subcard)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, totalScore)}%`,
                      backgroundColor: 'var(--btn-primary-bg)',
                    }}
                  />
                </div>

                {/* Read-Only Recorded Breakdown Grid */}
                {!isCollapsed && (
                  <div
                    className="pt-2.5 space-y-2.5"
                    style={{ borderTop: `1px solid ${cardBorder}` }}
                  >
                    <div className="grid grid-cols-2 gap-2">
                      {SCORE_FIELDS.map((field) => {
                        const val = course.scores[field.key];
                        const pct = Math.min(100, Math.round((val / field.max) * 100));
                        return (
                          <div
                            key={field.key}
                            className="rounded-[12px] px-3 py-2 space-y-1.5"
                            style={{
                              backgroundColor: 'var(--bg-subcard)',
                              border: `1px solid ${cardBorder}`,
                            }}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10.5px] font-sans font-semibold text-[var(--text-primary)] truncate">
                                {field.label}
                              </span>
                              <span className="text-[9px] font-sans font-bold text-[var(--text-accent-muted)] shrink-0">
                                {field.source}
                              </span>
                            </div>

                            <div className="flex items-baseline justify-between tabular-nums">
                              <span className="text-[14px] font-sans font-extrabold text-[var(--text-accent)] leading-none">
                                {val}
                                <span className="text-[10.5px] font-semibold text-[var(--text-secondary)]">
                                  {' '}
                                  / {field.max}
                                </span>
                              </span>
                              <span className="text-[10px] font-sans font-semibold text-[var(--text-secondary)]">
                                {pct}%
                              </span>
                            </div>

                            <div
                              className="h-1.5 w-full rounded-full overflow-hidden"
                              style={{
                                backgroundColor: isDark
                                  ? 'rgba(255, 255, 255, 0.08)'
                                  : 'rgba(29, 30, 68, 0.09)',
                              }}
                            >
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: 'var(--text-accent)',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
