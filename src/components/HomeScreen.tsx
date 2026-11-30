import { useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  CalendarCheck,
  ChevronRight,
  Clock,
  GraduationCap,
  Home,
  MapPin,
  Menu,
  QrCode,
  ScanLine,
} from 'lucide-react';
import { UecLogo } from './UecLogo';
import {
  AssignmentItem,
  INITIAL_ASSIGNMENTS,
  INITIAL_OUTLOOK_MESSAGES,
  INITIAL_PADEL_RESERVATIONS,
  INITIAL_SCHEDULE,
  MenuItem,
  OutlookMessage,
  PadelReservation,
  ScheduleSession,
  SessionAttendanceStatus,
} from '../data/campusData';
import { CafeteriaOrder } from '../data/cafeteriaStaffData';
import { ScheduleView } from './ScheduleView';
import { CafeteriaView } from './CafeteriaView';
import { AssignmentsView, LecturesView } from './AcademicsViews';
import {
  CampusLifeView,
  CampusMapView,
  MoreView,
  PadelBookingView,
  QrScannerView,
} from './CampusServicesViews';
import {
  DEFAULT_AVATAR_URL,
  ProfileView,
  StudentProfile,
} from './ProfileView';
import {
  computeSemesterStats,
  GpaCalculatorView,
  GpaCourseRow,
  INITIAL_GPA_COURSES,
} from './GpaCalculatorView';
import { OutlookNotificationsView } from './OutlookNotificationsView';
import { useTheme } from '../context/ThemeContext';

interface HomeScreenProps {
  studentId: string;
  role: string;
  cafeteriaMenu?: MenuItem[];
  onPlaceCafeteriaOrder?: (order: CafeteriaOrder) => void;
  outlookMessages?: OutlookMessage[];
  onMarkMailRead?: (id: string) => void;
  onMarkAllMailRead?: () => void;
  gpaCourses?: GpaCourseRow[];
  assignments?: AssignmentItem[];
  onSubmitAssignment?: (
    id: string,
    fileInfo: { fileName: string; fileSize: string }
  ) => void;
  onSignOut: () => void;
}

type AppView =
  | 'home'
  | 'schedule'
  | 'qr'
  | 'map'
  | 'more'
  | 'profile'
  | 'lectures'
  | 'assignments'
  | 'padel'
  | 'cafeteria'
  | 'campus-life'
  | 'gpa'
  | 'notifications';

export function HomeScreen({
  studentId,
  role,
  cafeteriaMenu,
  onPlaceCafeteriaOrder,
  outlookMessages: externalOutlookMessages,
  onMarkMailRead: externalMarkMailRead,
  onMarkAllMailRead: externalMarkAllMailRead,
  gpaCourses: externalGpaCourses,
  assignments: externalAssignments,
  onSubmitAssignment: externalSubmitAssignment,
  onSignOut,
}: HomeScreenProps) {
  const { isDark } = useTheme();
  const [activeView, setActiveView] = useState<AppView>('home');
  const [visitedViews, setVisitedViews] = useState<Record<string, boolean>>({});
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const [profile, setProfile] = useState<StudentProfile>({
    name: 'Shady Waleed',
    group: 'C2',
    email: 'shady.waleed@uec.edu',
    phone: '+20 100 458 2910',
    avatarUrl: DEFAULT_AVATAR_URL,
  });

  const [localOutlookMessages, setLocalOutlookMessages] = useState<OutlookMessage[]>(
    INITIAL_OUTLOOK_MESSAGES
  );
  const outlookMessages = externalOutlookMessages ?? localOutlookMessages;
  const [scheduleSessions, setScheduleSessions] = useState<ScheduleSession[]>(INITIAL_SCHEDULE);
  const [localAssignments, setLocalAssignments] = useState<AssignmentItem[]>(INITIAL_ASSIGNMENTS);
  const assignments = externalAssignments ?? localAssignments;
  const [lectureCourseFilter, setLectureCourseFilter] = useState<string | undefined>(undefined);
  const [padelReservations, setPadelReservations] = useState<Record<string, PadelReservation>>(
    INITIAL_PADEL_RESERVATIONS
  );
  const [activePadelKey, setActivePadelKey] = useState<string | null>(null);
  const gpaCourses = externalGpaCourses ?? INITIAL_GPA_COURSES;

  const handleUpdateProfile = (next: Partial<StudentProfile>) => {
    setProfile((prev) => ({ ...prev, ...next }));
  };

  const unreadCount = outlookMessages.filter((m) => m.unread).length;
  const nextLecture = scheduleSessions[0];
  const gpaStats = computeSemesterStats(gpaCourses);

  const handleToggleAttendance = (
    sessionId: string,
    nextStatus?: SessionAttendanceStatus
  ) => {
    setScheduleSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const resolved: SessionAttendanceStatus =
          nextStatus ?? (s.attendanceStatus === 'attended' ? 'absent' : 'attended');
        return {
          ...s,
          attendanceStatus: resolved,
          attended: resolved === 'attended',
        };
      })
    );
  };

  const handleMarkAttendance = (sessionId: string) => {
    setScheduleSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? { ...s, attended: true, attendanceStatus: 'attended' }
          : s
      )
    );
  };

  const handleSubmitAssignment = (
    id: string,
    fileInfo: { fileName: string; fileSize: string }
  ) => {
    if (externalSubmitAssignment) {
      externalSubmitAssignment(id, fileInfo);
      return;
    }
    setLocalAssignments((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              status: 'Submitted',
              dueDate: 'Submitted just now',
              submittedFileName: fileInfo.fileName,
              submittedFileSize: fileInfo.fileSize,
            }
          : a
      )
    );
  };

  const openNotifications = () => {
    setShowProfileMenu(false);
    setActiveView('notifications');
  };

  const handleMarkMailRead = (id: string) => {
    if (externalMarkMailRead) {
      externalMarkMailRead(id);
      return;
    }
    setLocalOutlookMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, unread: false } : m))
    );
  };

  const handleMarkAllMailRead = () => {
    if (externalMarkAllMailRead) {
      externalMarkAllMailRead();
      return;
    }
    setLocalOutlookMessages((prev) => prev.map((m) => ({ ...m, unread: false })));
  };

  const navigateTo = (view: AppView) => {
    setShowProfileMenu(false);
    if (view !== 'lectures') {
      setLectureCourseFilter(undefined);
    }
    setVisitedViews((prev) => (prev[view] ? prev : { ...prev, [view]: true }));
    setActiveView(view);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  };

  const isNavActive = (tab: 'home' | 'schedule' | 'qr' | 'map' | 'more') => activeView === tab;

  const campusLifeCardBg = isDark ? '#2B1F56' : '#CFC5DF';

  return (
    <div
      className={`relative flex flex-col w-full ${
        activeView === 'home' ? 'h-screen h-dvh overflow-hidden' : 'min-h-screen min-h-dvh'
      } select-none transition-colors duration-200`}
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      <div
        className={
          activeView === 'home'
            ? 'uec-page-back flex flex-col w-full h-full overflow-hidden transition-colors duration-200'
            : 'hidden'
        }
        style={{
          background: 'var(--bg-primary)',
          color: 'var(--text-primary)',
        }}
      >
            {/* Top Navy Header with Seamless Feathered University Backdrop */}
            <header
              className="relative flex flex-col h-[clamp(198px,28dvh,242px)] w-full text-white shrink-0 overflow-hidden"
              style={{
                background: isDark
                  ? 'linear-gradient(180deg, rgba(11, 16, 52, 0.96) 0%, rgba(18, 23, 66, 0.80) 62%, rgba(13, 18, 56, 0) 100%)'
                  : 'linear-gradient(180deg, #1D1E44 0%, #1D1E44 52%, rgba(29, 30, 68, 0.48) 78%, rgba(29, 30, 68, 0) 100%)',
              }}
            >
              {/* Feathered University Campus Photo (melts smoothly into top, left, right, and bottom) */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  maskImage:
                    'linear-gradient(to bottom, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.55) 16%, rgba(0,0,0,1) 30%, rgba(0,0,0,1) 70%, rgba(0,0,0,0) 100%)',
                  WebkitMaskImage:
                    'linear-gradient(to bottom, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.55) 16%, rgba(0,0,0,1) 30%, rgba(0,0,0,1) 70%, rgba(0,0,0,0) 100%)',
                }}
              >
                <div
                  className="w-full h-full"
                  style={{
                    maskImage:
                      'linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,0.22) 18%, rgba(0,0,0,1) 40%, rgba(0,0,0,1) 91%, rgba(0,0,0,0) 100%)',
                    WebkitMaskImage:
                      'linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,0.22) 18%, rgba(0,0,0,1) 40%, rgba(0,0,0,1) 91%, rgba(0,0,0,0) 100%)',
                  }}
                >
                  <img
                    src="/assets/aistudio/hero-2_2b4723cb.webp"
                    alt="University of East Capital campus building"
                    loading="eager"
                    decoding="sync"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-[58%_48%]"
                  />
                </div>
              </div>

              {/* Top Row: Compact UEC Logo on left, Student Info + Avatar + Bell on right */}
              <div className="relative z-30 flex items-center justify-between px-4 pt-2 pb-1">
                <UecLogo size="sm" />

                <div className="flex items-center gap-2.5">
                  <div className="text-right leading-[1.22] font-sans drop-shadow-[0_1px_4px_rgba(0,0,0,0.55)]">
                    <div className="text-[10.5px] font-semibold text-white/95">
                      <span className="text-white/75 font-medium">Name: </span>
                      {profile.name}
                    </div>
                    <div className="text-[10.5px] font-semibold text-white/95 tabular-nums">
                      <span className="text-white/75 font-medium">ID: </span>
                      {studentId}
                    </div>
                    <div className="text-[10.5px] font-semibold text-white/95">
                      <span className="text-white/75 font-medium">Group: </span>
                      {profile.group}
                    </div>
                  </div>

                  {/* Circular Student Portrait Avatar */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowProfileMenu((prev) => !prev)}
                      aria-label="Student profile menu"
                      className="w-[38px] h-[38px] rounded-full overflow-hidden border border-white/25 bg-[#31214F] shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DFD0B8] cursor-pointer shadow-md"
                    >
                      <img
                        src={profile.avatarUrl}
                        alt={profile.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>

                    {showProfileMenu && (
                      <div className="absolute right-0 mt-2 w-44 rounded-xl bg-[#1D1E44] border border-white/20 shadow-xl py-1.5 z-50">
                        <div className="px-3 py-1.5 border-b border-white/10 text-[11px] text-white/75">
                          {role} • ID {studentId}
                        </div>
                        <button
                          type="button"
                          onClick={() => navigateTo('profile')}
                          className="w-full text-left px-3 py-2 text-[12.5px] font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          My Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateTo('qr')}
                          className="w-full text-left px-3 py-2 text-[12.5px] font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          QR Scanner
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowProfileMenu(false);
                            onSignOut();
                          }}
                          className="w-full text-left px-3 py-2 text-[12.5px] font-medium text-[#FCF3BF] hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          Sign out to Login
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Notification Bell Icon */}
                  <button
                    type="button"
                    onClick={openNotifications}
                    aria-label="Notifications"
                    className="relative min-w-[34px] min-h-[38px] flex items-center justify-center text-white/90 hover:text-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DFD0B8] rounded-lg drop-shadow-[0_1px_4px_rgba(0,0,0,0.55)]"
                  >
                    <Bell className="w-[20px] h-[20px]" strokeWidth={1.85} />
                    {unreadCount > 0 && (
                      <span
                        className="absolute top-[6px] right-[5px] w-[7px] h-[7px] rounded-full bg-[#E87A70]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </div>
              </div>

              {/* Hero Headline + College Logo & Faculty Lockup */}
              <div className="relative z-20 flex items-end justify-between gap-2 flex-1 px-4 pb-3">
                <div className="flex flex-col justify-center max-w-[185px]">
                  <h1
                    className="font-serif font-extrabold text-[clamp(20px,3dvh,25px)] leading-[1.06] tracking-[-0.01em] drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)]"
                    style={{ color: isDark ? '#F5E2AC' : '#F3E3C3' }}
                  >
                    Discover,
                    <br />
                    Explore &amp;
                    <br />
                    Learn
                  </h1>

                  <p className="mt-1.5 text-[10.5px] font-sans font-medium text-white/95 drop-shadow-[0_1px_5px_rgba(0,0,0,0.55)]">
                    Your Campus in Your Pocket
                  </p>
                </div>

                {/* Faculty of Computer Science & AI Badge */}
                <div
                  className="flex items-center gap-1.5 rounded-[12px] px-2 py-1.5 shrink-0"
                  style={{
                    backgroundColor: isDark
                      ? 'rgba(18, 22, 58, 0.88)'
                      : 'rgba(29, 30, 68, 0.90)',
                    border: '1px solid rgba(245, 226, 172, 0.30)',
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.28)',
                  }}
                >
                  <img
                    src="/assets/aistudio/IMG_357a61b9-4c94-46a2-a998-b9a5eb030ccb_41aee01e.png"
                    alt="UEC Computer Science & AI Logo"
                    className="w-[32px] h-[32px] object-contain shrink-0 drop-shadow-[0_2px_5px_rgba(0,0,0,0.35)]"
                  />
                  <div className="leading-[1.12] text-left">
                    <div className="text-[10px] font-sans font-bold tracking-[0.01em] text-white">
                      Computer Science
                    </div>
                    <div
                      className="text-[10px] font-sans font-extrabold tracking-[0.02em]"
                      style={{ color: '#F5E2AC' }}
                    >
                      &amp; AI
                    </div>
                    <div
                      className="mt-0.5 pt-0.5 text-[8.5px] font-sans font-semibold tracking-[0.02em] text-white/85"
                      style={{ borderTop: '1px solid rgba(245, 226, 172, 0.24)' }}
                    >
                      Semester 1
                    </div>
                  </div>
                </div>
              </div>
            </header>

            {/* Fixed Single-Screen Body */}
            <main className="flex-1 min-h-0 px-4 pt-2.5 pb-[84px] flex flex-col justify-between gap-2">
              {/* 1. NEXT LECTURE Card */}
              <section
                aria-label="Next lecture"
                className="rounded-[16px] px-3.5 py-2.5 shrink-0"
                style={{
                  background: isDark
                    ? 'linear-gradient(135deg, rgba(33, 41, 98, 0.92) 0%, rgba(22, 27, 72, 0.96) 100%)'
                    : 'var(--bg-card)',
                  border: isDark
                    ? '1px solid rgba(245, 226, 172, 0.24)'
                    : '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[var(--text-accent)]">
                    <Calendar className="w-[14px] h-[14px]" strokeWidth={2.1} />
                    <span className="text-[10.5px] font-sans font-extrabold tracking-[0.04em] uppercase">
                      NEXT LECTURE
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigateTo('schedule')}
                    className="flex items-center gap-0.5 text-[10.5px] font-sans font-semibold text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    <span>View All</span>
                    <ChevronRight className="w-[13px] h-[13px]" strokeWidth={2.2} />
                  </button>
                </div>

                <div className="mt-1 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-sans font-extrabold text-[var(--text-primary)] leading-tight truncate">
                      {nextLecture.title}
                    </h2>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] font-sans font-medium text-[var(--text-secondary)]">
                      <Clock className="w-[12px] h-[12px] shrink-0" strokeWidth={1.95} />
                      <span className="tabular-nums">
                        {nextLecture.startTime} – {nextLecture.endTime}
                      </span>
                      <span aria-hidden="true" className="mx-0.5">
                        •
                      </span>
                      <MapPin className="w-[12px] h-[12px] shrink-0" strokeWidth={1.95} />
                      <span className="truncate">{nextLecture.location}</span>
                    </div>
                  </div>

                  {/* Raised Square PDF Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setLectureCourseFilter(nextLecture.code);
                      setVisitedViews((prev) => (prev.lectures ? prev : { ...prev, lectures: true }));
                      setActiveView('lectures');
                    }}
                    className="w-[54px] h-[54px] rounded-[13px] flex flex-col items-center justify-center gap-0.5 shrink-0 active:scale-95 transition-transform cursor-pointer focus:outline-none"
                    style={{
                      background: isDark
                        ? 'linear-gradient(145deg, #3D306D 0%, #272052 100%)'
                        : '#FAF4E8',
                      border: isDark
                        ? '1px solid rgba(245, 226, 172, 0.42)'
                        : '1px solid rgba(255, 255, 255, 0.8)',
                      color: isDark ? '#F5E2AC' : '#1D1E44',
                      boxShadow: isDark
                        ? '0 6px 14px rgba(10, 12, 36, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.10)'
                        : 'var(--shadow-card)',
                    }}
                  >
                    <svg
                      viewBox="0 0 28 30"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="w-[21px] h-[22px]"
                      aria-hidden="true"
                    >
                      <path
                        d="M6 2.5h11l5.5 5.5v18.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-22a2 2 0 0 1 2-2Z"
                        stroke="currentColor"
                        strokeWidth="1.95"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M17 2.5v5.5h5.5"
                        stroke="currentColor"
                        strokeWidth="1.95"
                        strokeLinejoin="round"
                      />
                      <text
                        x="13.2"
                        y="20.5"
                        textAnchor="middle"
                        fill="currentColor"
                        fontSize="6.8"
                        fontWeight="800"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        PDF
                      </text>
                    </svg>
                    <span className="text-[10.5px] font-sans font-extrabold leading-none">
                      PDF
                    </span>
                  </button>
                </div>
              </section>

              {/* 2. 2x2 Quick Action Grid */}
              <section aria-label="Quick actions" className="grid grid-cols-2 gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateTo('lectures')}
                  className="h-[clamp(66px,9.2dvh,84px)] rounded-[15px] flex flex-col items-center justify-center gap-1.5 active:scale-[0.98] transition-transform cursor-pointer focus:outline-none"
                  style={{
                    background: isDark
                      ? 'linear-gradient(155deg, rgba(39, 48, 114, 0.90) 0%, rgba(24, 30, 78, 0.95) 100%)'
                      : '#F3EBD8',
                    border: isDark
                      ? '1.5px solid rgba(196, 181, 253, 0.34)'
                      : '1.5px solid #7D6D86',
                    color: isDark ? '#F7F8FF' : '#2E2448',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <BookOpen
                    className="w-[21px] h-[21px]"
                    style={{ color: isDark ? '#DDD6FE' : 'currentColor' }}
                    strokeWidth={1.85}
                  />
                  <span className="text-[12px] font-sans font-bold leading-none">Courses</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('assignments')}
                  className="h-[clamp(66px,9.2dvh,84px)] rounded-[15px] flex flex-col items-center justify-center gap-1.5 active:scale-[0.98] transition-transform cursor-pointer focus:outline-none"
                  style={{
                    background: isDark
                      ? 'linear-gradient(155deg, rgba(39, 48, 114, 0.90) 0%, rgba(24, 30, 78, 0.95) 100%)'
                      : '#F3EBD8',
                    border: isDark
                      ? '1.5px solid rgba(196, 181, 253, 0.34)'
                      : '1.5px solid #7D6D86',
                    color: isDark ? '#F7F8FF' : '#2E2448',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <CalendarCheck
                    className="w-[21px] h-[21px]"
                    style={{ color: isDark ? '#DDD6FE' : 'currentColor' }}
                    strokeWidth={1.85}
                  />
                  <span className="text-[12px] font-sans font-bold leading-none">Assignments</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('padel')}
                  className="h-[clamp(66px,9.2dvh,84px)] rounded-[15px] flex flex-col items-center justify-center gap-1.5 active:scale-[0.98] transition-transform cursor-pointer focus:outline-none"
                  style={{
                    background: isDark
                      ? 'linear-gradient(155deg, rgba(68, 44, 102, 0.90) 0%, rgba(44, 28, 74, 0.95) 100%)'
                      : '#E4D1B0',
                    border: isDark
                      ? '1.5px solid rgba(245, 226, 172, 0.32)'
                      : 'none',
                    color: isDark ? '#F7F8FF' : '#2E2448',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <svg
                    viewBox="0 0 36 32"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-[29px] h-[26px]"
                    style={{ color: isDark ? '#F5E2AC' : 'currentColor' }}
                    aria-hidden="true"
                  >
                    <circle cx="18" cy="4.2" r="2.7" stroke="currentColor" strokeWidth="1.65" />
                    <path d="M16.2 2.9c1 .9 2.6.9 3.6 0" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                    <g transform="rotate(-38 14 16)">
                      <ellipse cx="14" cy="11.5" rx="6" ry="7.2" stroke="currentColor" strokeWidth="1.7" />
                      <line x1="14" y1="18.7" x2="14" y2="27" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                      <circle cx="12" cy="9.5" r="0.7" fill="currentColor" />
                      <circle cx="14" cy="9.5" r="0.7" fill="currentColor" />
                      <circle cx="16" cy="9.5" r="0.7" fill="currentColor" />
                      <circle cx="11" cy="11.7" r="0.7" fill="currentColor" />
                      <circle cx="13" cy="11.7" r="0.7" fill="currentColor" />
                      <circle cx="15" cy="11.7" r="0.7" fill="currentColor" />
                      <circle cx="17" cy="11.7" r="0.7" fill="currentColor" />
                      <circle cx="12" cy="13.9" r="0.7" fill="currentColor" />
                      <circle cx="14" cy="13.9" r="0.7" fill="currentColor" />
                      <circle cx="16" cy="13.9" r="0.7" fill="currentColor" />
                    </g>
                    <g transform="rotate(38 22 16)">
                      <ellipse cx="22" cy="11.5" rx="6" ry="7.2" stroke="currentColor" strokeWidth="1.7" />
                      <line x1="22" y1="18.7" x2="22" y2="27" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                      <circle cx="20" cy="9.5" r="0.7" fill="currentColor" />
                      <circle cx="22" cy="9.5" r="0.7" fill="currentColor" />
                      <circle cx="24" cy="9.5" r="0.7" fill="currentColor" />
                      <circle cx="19" cy="11.7" r="0.7" fill="currentColor" />
                      <circle cx="21" cy="11.7" r="0.7" fill="currentColor" />
                      <circle cx="23" cy="11.7" r="0.7" fill="currentColor" />
                      <circle cx="25" cy="11.7" r="0.7" fill="currentColor" />
                      <circle cx="20" cy="13.9" r="0.7" fill="currentColor" />
                      <circle cx="22" cy="13.9" r="0.7" fill="currentColor" />
                      <circle cx="24" cy="13.9" r="0.7" fill="currentColor" />
                    </g>
                  </svg>
                  <span className="text-[12px] font-sans font-bold leading-none">Padel Booking</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('cafeteria')}
                  className="h-[clamp(66px,9.2dvh,84px)] rounded-[15px] flex flex-col items-center justify-center gap-1.5 active:scale-[0.98] transition-transform cursor-pointer focus:outline-none"
                  style={{
                    background: isDark
                      ? 'linear-gradient(155deg, rgba(68, 44, 102, 0.90) 0%, rgba(44, 28, 74, 0.95) 100%)'
                      : '#E4D1B0',
                    border: isDark
                      ? '1.5px solid rgba(245, 226, 172, 0.32)'
                      : 'none',
                    color: isDark ? '#F7F8FF' : '#2E2448',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <svg
                    viewBox="0 0 36 32"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-[26px] h-[23px]"
                    style={{ color: isDark ? '#F5E2AC' : 'currentColor' }}
                    aria-hidden="true"
                  >
                    <path d="M10.5 7.5c0-1.4 1.3-1.8 1.3-3.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    <path d="M14.5 7.5c0-1.4 1.3-1.8 1.3-3.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    <path d="M7.5 11.5h11v6.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-6.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                    <path d="M18.5 13h1.8a2.2 2.2 0 0 1 0 4.4h-1.8" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M5.5 25.5h15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    <path d="M27.5 6v6.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    <path d="M25 6v4.5a2.5 2.5 0 0 0 5 0V6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    <path d="M27.5 13v13" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                  </svg>
                  <span className="text-[12px] font-sans font-bold leading-none">Cafeteria</span>
                </button>
              </section>

              {/* 3. GPA & Grades Section */}
              <section aria-label="GPA and Grades" className="shrink-0">
                <div className="flex items-center justify-between mb-1.5">
                  <h2 className="font-serif font-extrabold text-[15.5px] text-[var(--text-primary)] leading-tight">
                    GPA &amp; Grades
                  </h2>

                  <button
                    type="button"
                    onClick={() => navigateTo('gpa')}
                    className="flex items-center gap-0.5 text-[10.5px] font-sans font-semibold text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    <span>View All</span>
                    <ChevronRight className="w-[13px] h-[13px]" strokeWidth={2.2} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => navigateTo('gpa')}
                  className="w-full text-left rounded-[15px] px-3 py-2 flex items-center justify-between active:scale-[0.99] transition-transform cursor-pointer focus:outline-none"
                  style={{
                    background: isDark
                      ? 'linear-gradient(135deg, rgba(58, 38, 102, 0.90) 0%, rgba(36, 24, 74, 0.95) 100%)'
                      : 'var(--bg-card-accent)',
                    border: isDark
                      ? '1px solid rgba(212, 188, 255, 0.26)'
                      : '1px solid var(--border-accent-card)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-[4.5px] h-[38px] rounded-full shrink-0"
                      style={{
                        backgroundColor: isDark ? '#F5E2AC' : 'var(--btn-primary-bg)',
                        boxShadow: isDark ? '0 0 10px rgba(245, 226, 172, 0.35)' : undefined,
                      }}
                      aria-hidden="true"
                    />
                    <div
                      className="w-[36px] h-[36px] rounded-[11px] flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: isDark ? 'rgba(11, 16, 46, 0.55)' : 'var(--bg-card)',
                        border: isDark
                          ? '1px solid rgba(245, 226, 172, 0.32)'
                          : '1px solid var(--border-accent-card)',
                        color: isDark ? '#F5E2AC' : 'var(--text-accent)',
                      }}
                    >
                      <Award className="w-[18px] h-[18px]" strokeWidth={2} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[14px] font-sans font-extrabold text-[var(--text-primary)] leading-snug truncate tabular-nums">
                        GPA: {gpaStats.gpa.toFixed(2)}{' '}
                        <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          / 4.00
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-sans font-medium text-[var(--text-secondary)] truncate">
                        <GraduationCap className="w-[12px] h-[12px] shrink-0" strokeWidth={1.95} />
                        <span className="truncate">Semester 1</span>
                      </div>
                    </div>
                  </div>

                  <ChevronRight className="w-[17px] h-[17px] text-[var(--text-primary)] shrink-0" strokeWidth={2.2} />
                </button>
              </section>

              {/* 4. CAMPUS LIFE Banner Card */}
              <section aria-label="Campus life" className="shrink-0">
                <button
                  type="button"
                  onClick={() => navigateTo('campus-life')}
                  className="relative w-full text-left overflow-hidden rounded-[15px] h-[clamp(66px,8.8dvh,82px)] flex items-center active:scale-[0.99] transition-transform cursor-pointer focus:outline-none"
                  style={{
                    backgroundColor: campusLifeCardBg,
                    border: isDark
                      ? '1px solid rgba(212, 188, 255, 0.28)'
                      : '1px solid var(--border-accent-card)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div className="absolute left-0 top-0 bottom-0 w-[62%] overflow-hidden">
                    <img
                      src="/assets/images/campus_concert.jpg"
                      alt="Campus concert event"
                      loading="eager"
                      decoding="sync"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-[50%_38%]"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 right-0 w-20"
                      style={{
                        background: `linear-gradient(to right, transparent, ${campusLifeCardBg})`,
                      }}
                    />
                  </div>

                  <svg
                    viewBox="0 0 400 92"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M 168 0 C 198 26, 214 56, 218 92 L 400 92 L 400 0 Z"
                      fill={campusLifeCardBg}
                    />
                  </svg>

                  <div className="relative z-10 ml-[48%] flex-1 pr-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div
                        className="text-[14px] font-sans font-extrabold tracking-[0.02em] leading-tight"
                        style={{ color: isDark ? '#F5E2AC' : 'var(--text-primary)' }}
                      >
                        CAMPUS LIFE
                      </div>
                    </div>
                    <ChevronRight
                      className="w-[17px] h-[17px] shrink-0"
                      style={{ color: isDark ? '#F5E2AC' : 'var(--text-primary)' }}
                      strokeWidth={2.2}
                    />
                  </div>
                </button>
              </section>
            </main>
      </div>

      {activeView === 'schedule' && (
        <div className="uec-page-soft w-full">
          <ScheduleView
            sessions={scheduleSessions}
            onToggleAttendance={handleToggleAttendance}
            onBack={() => navigateTo('home')}
          />
        </div>
      )}

      {(activeView === 'cafeteria' || visitedViews.cafeteria) && (
        <div className={activeView === 'cafeteria' ? 'uec-page-forward w-full' : 'hidden'}>
          <CafeteriaView
            studentId={studentId}
            studentName={profile.name}
            defaultPhone={profile.phone}
            menuItems={cafeteriaMenu}
            onOrderPlaced={onPlaceCafeteriaOrder}
            onBack={() => navigateTo('home')}
          />
        </div>
      )}

      {(activeView === 'lectures' || visitedViews.lectures) && (
        <div className={activeView === 'lectures' ? 'uec-page-forward w-full' : 'hidden'}>
          <LecturesView
            initialCourseCode={lectureCourseFilter}
            assignments={assignments}
            gpaCourses={gpaCourses}
            onSubmitAssignment={handleSubmitAssignment}
            onBack={() => navigateTo('home')}
          />
        </div>
      )}

      {activeView === 'assignments' && (
        <div className="uec-page-forward w-full">
          <AssignmentsView
            assignments={assignments}
            onSubmitAssignment={handleSubmitAssignment}
            onBack={() => navigateTo('home')}
          />
        </div>
      )}

      {activeView === 'padel' && (
        <div className="uec-page-forward w-full">
          <PadelBookingView
            studentId={studentId}
            reservations={padelReservations}
            activeBookingKey={activePadelKey}
            onChangeReservations={setPadelReservations}
            onChangeActiveBookingKey={setActivePadelKey}
            onBack={() => navigateTo('home')}
          />
        </div>
      )}

      {(activeView === 'campus-life' || visitedViews['campus-life']) && (
        <div className={activeView === 'campus-life' ? 'uec-page-forward w-full' : 'hidden'}>
          <CampusLifeView onBack={() => navigateTo('home')} />
        </div>
      )}

      {activeView === 'gpa' && (
        <div className="uec-page-forward w-full">
          <GpaCalculatorView
            courses={gpaCourses}
            onBack={() => navigateTo('home')}
          />
        </div>
      )}

      {activeView === 'qr' && (
        <div className="uec-page-soft w-full">
          <QrScannerView
            studentId={studentId}
            studentName={profile.name}
            studentGroup={profile.group}
            sessions={scheduleSessions}
            onMarkAttendance={handleMarkAttendance}
            onBack={() => navigateTo('home')}
          />
        </div>
      )}

      {(activeView === 'map' || visitedViews.map) && (
        <div className={activeView === 'map' ? 'uec-page-soft w-full' : 'hidden'}>
          <CampusMapView onBack={() => navigateTo('home')} />
        </div>
      )}

      {activeView === 'more' && (
        <div className="uec-page-soft w-full">
          <MoreView
            studentId={studentId}
            role={role}
            studentName={profile.name}
            studentGroup={profile.group}
            avatarUrl={profile.avatarUrl}
            onOpenNotifications={openNotifications}
            onNavigateTab={(tab) => navigateTo(tab)}
            onBack={() => navigateTo('home')}
            onSignOut={onSignOut}
          />
        </div>
      )}

      {activeView === 'profile' && (
        <div className="uec-page-forward w-full">
          <ProfileView
            studentId={studentId}
            role={role}
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onBack={() => navigateTo('more')}
          />
        </div>
      )}

      {activeView === 'notifications' && (
        <div className="uec-page-forward w-full">
          <OutlookNotificationsView
            studentEmail={profile.email}
            messages={outlookMessages}
            onMarkRead={handleMarkMailRead}
            onMarkAllRead={handleMarkAllMailRead}
            onBack={() => navigateTo('home')}
          />
        </div>
      )}

      {/* Fixed Bottom Navigation Bar (rounded top 26px) */}
      <nav
        aria-label="Bottom navigation"
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 rounded-t-[26px] transition-colors duration-200"
        style={{
          backgroundColor: 'var(--nav-bg)',
          boxShadow: 'var(--nav-shadow)',
          borderTop: isDark ? '1px solid rgba(245, 226, 172, 0.14)' : 'none',
        }}
      >
        <div className="grid grid-cols-5 items-center h-[68px] px-2">
          {/* Home */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            aria-current={isNavActive('home') ? 'page' : undefined}
            className="flex flex-col items-center justify-center cursor-pointer focus:outline-none"
          >
            {isNavActive('home') ? (
              <div
                className="uec-nav-pop rounded-[18px] px-4 py-1.5 flex flex-col items-center justify-center shadow-sm"
                style={{
                  backgroundColor: 'var(--nav-active-bg)',
                  color: 'var(--nav-active-text)',
                }}
              >
                <Home className="w-[19px] h-[19px]" strokeWidth={2.2} fill="currentColor" />
                <span className="mt-0.5 text-[10.5px] font-sans font-semibold leading-none">
                  Home
                </span>
              </div>
            ) : (
              <div
                className="min-h-[48px] flex flex-col items-center justify-center gap-1 hover:opacity-75 transition-opacity"
                style={{ color: 'var(--nav-inactive-text)' }}
              >
                <Home className="w-[20px] h-[20px]" strokeWidth={1.95} />
                <span className="text-[9.5px] font-sans font-semibold leading-none">Home</span>
              </div>
            )}
          </button>

          {/* Schedule */}
          <button
            type="button"
            onClick={() => navigateTo('schedule')}
            aria-current={isNavActive('schedule') ? 'page' : undefined}
            className="flex flex-col items-center justify-center cursor-pointer focus:outline-none"
          >
            {isNavActive('schedule') ? (
              <div
                className="uec-nav-pop rounded-[18px] px-3.5 py-1.5 flex flex-col items-center justify-center shadow-sm"
                style={{
                  backgroundColor: 'var(--nav-active-bg)',
                  color: 'var(--nav-active-text)',
                }}
              >
                <Calendar className="w-[19px] h-[19px]" strokeWidth={2.2} />
                <span className="mt-0.5 text-[9.5px] font-sans font-semibold leading-none">
                  Schedule
                </span>
              </div>
            ) : (
              <div
                className="min-h-[48px] flex flex-col items-center justify-center gap-1 hover:opacity-75 transition-opacity"
                style={{ color: 'var(--nav-inactive-text)' }}
              >
                <Calendar className="w-[20px] h-[20px]" strokeWidth={1.95} />
                <span className="text-[9.5px] font-sans font-semibold leading-none">Schedule</span>
              </div>
            )}
          </button>

          {/* Protruding Circular QR Scanner Button */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => navigateTo('qr')}
              aria-label="QR Scanner"
              aria-current={isNavActive('qr') ? 'page' : undefined}
              className={`w-[62px] h-[62px] -mt-6 rounded-full border-[4px] shadow-[0_4px_12px_rgba(29,30,68,0.22)] flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all cursor-pointer focus:outline-none ${
                isNavActive('qr') ? 'ring-2 ring-black/20' : ''
              }`}
                style={{
                  borderColor: 'var(--nav-scan-border)',
                  backgroundColor: isNavActive('qr')
                    ? isDark
                      ? '#F5E2AC'
                      : '#1D1E44'
                    : 'var(--nav-scan-bg)',
                  color: isNavActive('qr')
                    ? isDark
                      ? '#171936'
                      : '#FAEEBE'
                    : 'var(--nav-scan-text)',
                  boxShadow: isDark
                    ? '0 6px 18px rgba(4, 6, 22, 0.65), 0 0 0 1px rgba(245, 226, 172, 0.28)'
                    : undefined,
                }}
            >
              {isNavActive('qr') ? (
                <ScanLine className="w-[22px] h-[22px]" strokeWidth={2.1} />
              ) : (
                <QrCode className="w-[22px] h-[22px]" strokeWidth={2} />
              )}
              <span className="text-[9px] font-sans font-bold leading-none tracking-wide">
                Scan
              </span>
            </button>
          </div>

          {/* Map */}
          <button
            type="button"
            onClick={() => navigateTo('map')}
            aria-current={isNavActive('map') ? 'page' : undefined}
            className="flex flex-col items-center justify-center cursor-pointer focus:outline-none"
          >
            {isNavActive('map') ? (
              <div
                className="uec-nav-pop rounded-[18px] px-4 py-1.5 flex flex-col items-center justify-center shadow-sm"
                style={{
                  backgroundColor: 'var(--nav-active-bg)',
                  color: 'var(--nav-active-text)',
                }}
              >
                <MapPin className="w-[19px] h-[19px]" strokeWidth={2.2} />
                <span className="mt-0.5 text-[9.5px] font-sans font-semibold leading-none">
                  Map
                </span>
              </div>
            ) : (
              <div
                className="min-h-[48px] flex flex-col items-center justify-center gap-1 hover:opacity-75 transition-opacity"
                style={{ color: 'var(--nav-inactive-text)' }}
              >
                <MapPin className="w-[20px] h-[20px]" strokeWidth={1.95} />
                <span className="text-[9.5px] font-sans font-semibold leading-none">Map</span>
              </div>
            )}
          </button>

          {/* More */}
          <button
            type="button"
            onClick={() => navigateTo('more')}
            aria-current={isNavActive('more') ? 'page' : undefined}
            className="flex flex-col items-center justify-center cursor-pointer focus:outline-none"
          >
            {isNavActive('more') ? (
              <div
                className="uec-nav-pop rounded-[18px] px-4 py-1.5 flex flex-col items-center justify-center shadow-sm"
                style={{
                  backgroundColor: 'var(--nav-active-bg)',
                  color: 'var(--nav-active-text)',
                }}
              >
                <Menu className="w-[19px] h-[19px]" strokeWidth={2.2} />
                <span className="mt-0.5 text-[9.5px] font-sans font-semibold leading-none">
                  More
                </span>
              </div>
            ) : (
              <div
                className="min-h-[48px] flex flex-col items-center justify-center gap-1 hover:opacity-75 transition-opacity"
                style={{ color: 'var(--nav-inactive-text)' }}
              >
                <Menu className="w-[20px] h-[20px]" strokeWidth={1.95} />
                <span className="text-[9.5px] font-sans font-semibold leading-none">More</span>
              </div>
            )}
          </button>
        </div>
      </nav>
    </div>
  );
}
