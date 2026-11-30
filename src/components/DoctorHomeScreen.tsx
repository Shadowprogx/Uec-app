import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FileUp,
  Home,
  LogOut,
  Mail,
  Menu,
  Moon,
  Plus,
  QrCode,
  RefreshCw,
  Reply,
  Send,
  Sun,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { UecLogo } from './UecLogo';
import { useTheme } from '../context/ThemeContext';
import { OutlookMessage } from '../data/campusData';
import {
  DOCTOR_COURSES,
  DoctorAccountId,
  DoctorCourseConfig,
  DoctorFileCategory,
  DoctorLecture,
  DoctorPublishedFile,
} from '../data/doctorData';

interface DoctorHomeScreenProps {
  doctorId: DoctorAccountId;
  onSendStudentOutlookMessage?: (msg: OutlookMessage) => void;
  onSignOut: () => void;
}

type DoctorView = 'home' | 'content' | 'attendance' | 'outlook' | 'more';
type ContentTab = 'sections' | 'files' | 'lectures';
type AttendanceMode = 'qr' | 'manual';

interface DoctorOutlookMail {
  id: string;
  folder: 'inbox' | 'sent';
  sender: string;
  senderEmail: string;
  recipient: string;
  subject: string;
  preview: string;
  body: string;
  time: string;
  unread: boolean;
  category: 'Students' | 'TA' | 'Admin' | 'Sent';
}

function buildInitialDoctorMail(course: DoctorCourseConfig): DoctorOutlookMail[] {
  const doctorEmail = `dr.${course.courseCode.toLowerCase()}@uec.edu`;
  const firstStudent = course.students[0];
  return [
    {
      id: `doc-mail-1-${course.id}`,
      folder: 'inbox',
      sender: `${firstStudent.name}`,
      senderEmail: `${firstStudent.id}@uec.edu`,
      recipient: doctorEmail,
      subject: `${course.courseCode} Lecture Inquiry & Slides Request`,
      preview: `Hello Doctor, could you share the annotated slides from ${course.lectures[1]?.number ?? 'Lecture 2'}?`,
      body: `Dear ${course.doctorName},\n\nCould you kindly upload the worked examples covered at the end of ${course.lectures[1]?.number ?? 'Lecture 2'} for ${course.courseTitle} (${course.courseCode})?\n\nBest regards,\n${firstStudent.name}`,
      time: '10:15 AM',
      unread: true,
      category: 'Students',
    },
    {
      id: `doc-mail-2-${course.id}`,
      folder: 'inbox',
      sender: `TA (${course.shortTitle})`,
      senderEmail: `ta.${course.courseCode.toLowerCase()}@uec.edu`,
      recipient: doctorEmail,
      subject: `Section Attendance & Quiz 2 Summary (${course.courseCode})`,
      preview: `All ${course.students.length} students completed Quiz 2 across the lab & tutorial sections.`,
      body: `Dear ${course.doctorName},\n\nAll sections for ${course.courseCode} are up to date with attendance logs and Quiz 2 scores are ready for your review.`,
      time: 'Yesterday',
      unread: false,
      category: 'TA',
    },
  ];
}

const DOCTOR_FILE_CATEGORIES: DoctorFileCategory[] = [
  'Assignment',
  'Lecture Slides',
  'Section Explanation',
  'Quiz',
  'Sheet',
];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function isFinderCell(r: number, c: number, size: number): boolean | null {
  const inTopLeft = r < 7 && c < 7;
  const inTopRight = r < 7 && c >= size - 7;
  const inBottomLeft = r >= size - 7 && c < 7;

  if (!inTopLeft && !inTopRight && !inBottomLeft) return null;

  const lr = inBottomLeft ? r - (size - 7) : r;
  const lc = inTopRight ? c - (size - 7) : c;

  if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
  if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
  return false;
}

function LectureQrSvg({ seed }: { seed: string }) {
  const size = 25;
  const cells = useMemo(() => {
    const grid: boolean[][] = [];
    const baseHash = hashSeed(seed);

    for (let r = 0; r < size; r += 1) {
      const row: boolean[] = [];
      for (let c = 0; c < size; c += 1) {
        const finder = isFinderCell(r, c, size);
        if (finder !== null) {
          row.push(finder);
          continue;
        }
        if (
          (r === 7 && c <= 7) ||
          (c === 7 && r <= 7) ||
          (r === 7 && c >= size - 8) ||
          (c === size - 8 && r <= 7) ||
          (r === size - 8 && c <= 7) ||
          (c === 7 && r >= size - 8)
        ) {
          row.push(false);
          continue;
        }
        if (r === 6 || c === 6) {
          row.push((r + c) % 2 === 0);
          continue;
        }
        const bitHash = hashSeed(`${seed}:${r}:${c}:${baseHash}`);
        row.push(bitHash % 100 < 52);
      }
      grid.push(row);
    }
    return grid;
  }, [seed]);

  return (
    <div className="p-3.5 rounded-[18px] bg-white shadow-md inline-block">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-[184px] h-[184px] block"
        role="img"
        aria-label={`Lecture attendance QR code ${seed}`}
      >
        <rect width={size} height={size} fill="#FFFFFF" />
        {cells.map((row, r) =>
          row.map((filled, c) =>
            filled ? (
              <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#171936" />
            ) : null
          )
        )}
      </svg>
    </div>
  );
}

interface PreviewMaterial {
  title: string;
  subtitle: string;
  fileName: string;
  fileSize: string;
  bodyText: string;
}

export function DoctorHomeScreen({
  doctorId,
  onSendStudentOutlookMessage,
  onSignOut,
}: DoctorHomeScreenProps) {
  const [activeCourseId, setActiveCourseId] = useState<DoctorAccountId>(doctorId);
  const course = DOCTOR_COURSES[activeCourseId];
  const doctorEmail = `dr.${course.courseCode.toLowerCase()}@uec.edu`;
  const { theme, isDark, setTheme } = useTheme();

  const [activeView, setActiveView] = useState<DoctorView>('home');
  const [showMenuPopover, setShowMenuPopover] = useState(false);

  // Doctor Outlook Mail state
  const [outlookMessagesByCourse, setOutlookMessagesByCourse] = useState<
    Record<DoctorAccountId, DoctorOutlookMail[]>
  >(() => ({
    '11': buildInitialDoctorMail(DOCTOR_COURSES['11']),
    '12': buildInitialDoctorMail(DOCTOR_COURSES['12']),
    '13': buildInitialDoctorMail(DOCTOR_COURSES['13']),
    '14': buildInitialDoctorMail(DOCTOR_COURSES['14']),
  }));
  const [mailFilter, setMailFilter] = useState<'All' | 'Inbox' | 'Unread' | 'Sent'>('All');
  const [expandedMailId, setExpandedMailId] = useState<string | null>(null);
  const [showMailComposer, setShowMailComposer] = useState(true);
  const [mailTo, setMailTo] = useState(`All ${DOCTOR_COURSES[doctorId].courseCode} Students`);
  const [mailSubject, setMailSubject] = useState('');
  const [mailBody, setMailBody] = useState('');
  const [mailError, setMailError] = useState<string | null>(null);
  const [mailSentNotice, setMailSentNotice] = useState<string | null>(null);

  // Content & Files state
  const [contentTab, setContentTab] = useState<ContentTab>('sections');
  const [publishedFilesByCourse, setPublishedFilesByCourse] = useState<
    Record<DoctorAccountId, DoctorPublishedFile[]>
  >(() => ({
    '11': DOCTOR_COURSES['11'].initialFiles,
    '12': DOCTOR_COURSES['12'].initialFiles,
    '13': DOCTOR_COURSES['13'].initialFiles,
    '14': DOCTOR_COURSES['14'].initialFiles,
  }));

  // Upload modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [fileTitle, setFileTitle] = useState('');
  const [fileCategory, setFileCategory] = useState<DoctorFileCategory>('Assignment');
  const [fileTargetGroup, setFileTargetGroup] = useState('All Students');
  const [fileDueDate, setFileDueDate] = useState('Nov 26 · 23:59');
  const [pickedFile, setPickedFile] = useState<{ name: string; size: string } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Material Preview modal
  const [previewItem, setPreviewItem] = useState<PreviewMaterial | null>(null);

  // Lecture Attendance & QR state
  const [selectedLectureIdByCourse, setSelectedLectureIdByCourse] = useState<
    Record<DoctorAccountId, string>
  >({
    '11': DOCTOR_COURSES['11'].lectures[0].id,
    '12': DOCTOR_COURSES['12'].lectures[0].id,
    '13': DOCTOR_COURSES['13'].lectures[0].id,
    '14': DOCTOR_COURSES['14'].lectures[0].id,
  });
  const [attendanceMode, setAttendanceMode] = useState<AttendanceMode>('qr');
  const [qrSequenceByLecture, setQrSequenceByLecture] = useState<Record<string, number>>({});
  const [qrNotice, setQrNotice] = useState<string | null>(null);

  // Manual attendance map: lectureId -> studentId -> boolean
  const [attendanceByLecture, setAttendanceByLecture] = useState<
    Record<string, Record<string, boolean>>
  >(() => {
    const initial: Record<string, Record<string, boolean>> = {};
    (Object.keys(DOCTOR_COURSES) as DoctorAccountId[]).forEach((cid) => {
      const c = DOCTOR_COURSES[cid];
      c.lectures.forEach((lec, lIdx) => {
        const map: Record<string, boolean> = {};
        c.students.forEach((st, sIdx) => {
          map[st.id] = (sIdx + lIdx) % 5 !== 4;
        });
        initial[lec.id] = map;
      });
    });
    return initial;
  });

  const activeLectureId =
    selectedLectureIdByCourse[activeCourseId] ?? course.lectures[0].id;
  const activeLecture: DoctorLecture =
    course.lectures.find((l) => l.id === activeLectureId) ?? course.lectures[0];

  const publishedFiles = publishedFilesByCourse[activeCourseId];
  const outlookMessages = outlookMessagesByCourse[activeCourseId];
  const unreadMailCount = useMemo(
    () => outlookMessages.filter((m) => m.unread).length,
    [outlookMessages]
  );
  const sentMailCount = useMemo(
    () => outlookMessages.filter((m) => m.folder === 'sent').length,
    [outlookMessages]
  );
  const filteredMail = useMemo(() => {
    if (mailFilter === 'Inbox') return outlookMessages.filter((m) => m.folder === 'inbox');
    if (mailFilter === 'Unread') return outlookMessages.filter((m) => m.unread);
    if (mailFilter === 'Sent') return outlookMessages.filter((m) => m.folder === 'sent');
    return outlookMessages;
  }, [outlookMessages, mailFilter]);

  const currentLectureAttendance = attendanceByLecture[activeLecture.id] ?? {};
  const presentCount = course.students.filter((st) => currentLectureAttendance[st.id]).length;

  const getLectureQrValue = (lec: DoctorLecture) => {
    const seq = qrSequenceByLecture[lec.id] ?? 0;
    return seq === 0 ? lec.qrSeed : `${lec.qrSeed}-S${seq}`;
  };

  const navigateTo = (view: DoctorView) => {
    setShowMenuPopover(false);
    setActiveView(view);
  };

  const openOutlookComposer = () => {
    setMailTo(`All ${course.courseCode} Students`);
    setMailError(null);
    setMailSentNotice(null);
    setShowMailComposer(true);
    navigateTo('outlook');
  };

  const handleMarkMailRead = (id: string) => {
    setOutlookMessagesByCourse((prev) => ({
      ...prev,
      [activeCourseId]: prev[activeCourseId].map((m) =>
        m.id === id ? { ...m, unread: false } : m
      ),
    }));
  };

  const handleMarkAllMailRead = () => {
    setOutlookMessagesByCourse((prev) => ({
      ...prev,
      [activeCourseId]: prev[activeCourseId].map((m) => ({ ...m, unread: false })),
    }));
  };

  const handleReplyMail = (msg: DoctorOutlookMail) => {
    setMailTo(`${msg.sender} <${msg.senderEmail}>`);
    setMailSubject(msg.subject.startsWith('Re:') ? msg.subject : `Re: ${msg.subject}`);
    setMailError(null);
    setMailSentNotice(null);
    setShowMailComposer(true);
  };

  const handleSendOutlookMail = (e: React.FormEvent) => {
    e.preventDefault();
    const toClean = mailTo.trim();
    const subjClean = mailSubject.trim();
    const bodyClean = mailBody.trim();

    if (!toClean) {
      setMailError('Please specify a recipient.');
      return;
    }
    if (!subjClean) {
      setMailError('Please enter a message subject.');
      return;
    }
    if (!bodyClean) {
      setMailError('Please write a message before sending.');
      return;
    }

    const newMail: DoctorOutlookMail = {
      id: `doc-sent-${Date.now()}`,
      folder: 'sent',
      sender: course.doctorName,
      senderEmail: doctorEmail,
      recipient: toClean,
      subject: subjClean,
      preview: bodyClean,
      body: bodyClean,
      time: 'Just now',
      unread: false,
      category: 'Sent',
    };

    setOutlookMessagesByCourse((prev) => ({
      ...prev,
      [activeCourseId]: [newMail, ...prev[activeCourseId]],
    }));
    setExpandedMailId(newMail.id);
    setMailSubject('');
    setMailBody('');
    setMailError(null);
    setMailSentNotice(`Message sent via Outlook to ${toClean}`);

    // Deliver directly to Student Outlook inbox when addressing students
    onSendStudentOutlookMessage?.({
      id: `stu-from-doc-${Date.now()}`,
      sender: course.doctorName,
      senderEmail: doctorEmail,
      subject: `[${course.courseCode}] ${subjClean}`,
      preview: bodyClean,
      body: `${bodyClean}\n\n— Sent to: ${toClean}`,
      time: 'Just now',
      category: 'Academic',
      unread: true,
    });
  };

  const openLectureAttendance = (lectureId: string, mode: AttendanceMode) => {
    setSelectedLectureIdByCourse((prev) => ({
      ...prev,
      [activeCourseId]: lectureId,
    }));
    setAttendanceMode(mode);
    setQrNotice(null);
    navigateTo('attendance');
  };

  const handleGenerateNewQr = (lec: DoctorLecture) => {
    setQrSequenceByLecture((prev) => {
      const next = (prev[lec.id] ?? 0) + 1;
      return { ...prev, [lec.id]: next };
    });
    setQrNotice(`Fresh QR code generated for ${lec.number}.`);
  };

  const toggleStudentAttendance = (studentId: string) => {
    setAttendanceByLecture((prev) => {
      const current = prev[activeLecture.id] ?? {};
      return {
        ...prev,
        [activeLecture.id]: {
          ...current,
          [studentId]: !current[studentId],
        },
      };
    });
  };

  const setAllLectureAttendance = (present: boolean) => {
    setAttendanceByLecture((prev) => {
      const updated: Record<string, boolean> = {};
      course.students.forEach((st) => {
        updated[st.id] = present;
      });
      return {
        ...prev,
        [activeLecture.id]: updated,
      };
    });
  };

  const openUploadModal = (
    presetCategory: DoctorFileCategory = 'Assignment',
    presetTarget = 'All Students'
  ) => {
    setFileCategory(presetCategory);
    setFileTargetGroup(presetTarget);
    setFileTitle('');
    setFileDueDate('Nov 26 · 23:59');
    setPickedFile(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setShowUploadModal(true);
  };

  const handlePickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const kb = Math.max(1, Math.round(file.size / 1024));
    const formatted = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
    setPickedFile({ name: file.name, size: formatted });
    if (!fileTitle.trim()) {
      setFileTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
    setUploadError(null);
  };

  const handlePublishFile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileTitle.trim()) {
      setUploadError('Please enter a title for the file or assignment.');
      return;
    }
    if (!pickedFile) {
      setUploadError('Please select a file from your device.');
      return;
    }

    const newItem: DoctorPublishedFile = {
      id: `doc-file-${Date.now()}`,
      title: fileTitle.trim(),
      category: fileCategory,
      targetGroup: fileTargetGroup,
      fileName: pickedFile.name,
      fileSize: pickedFile.size,
      uploadedAt: 'Just now',
      dueDate:
        fileCategory === 'Assignment' ? fileDueDate.trim() || 'Nov 26 · 23:59' : undefined,
    };

    setPublishedFilesByCourse((prev) => ({
      ...prev,
      [activeCourseId]: [newItem, ...prev[activeCourseId]],
    }));
    setShowUploadModal(false);
    setContentTab('files');
  };

  const handleDeleteFile = (fileId: string) => {
    setPublishedFilesByCourse((prev) => ({
      ...prev,
      [activeCourseId]: prev[activeCourseId].filter((f) => f.id !== fileId),
    }));
  };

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
      <AnimatePresence mode="wait">
        {/* 1. DOCTOR HOME SCREEN (TWO MAIN OUTER ICONS) */}
        {activeView === 'home' && (
          <motion.div
            key="doc-home"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col w-full h-full overflow-hidden"
          >
            {/* Unified Feathered Header with Welcome Doctor */}
            <header
              className="relative flex flex-col h-[clamp(182px,25.5dvh,222px)] w-full text-white shrink-0 overflow-hidden"
              style={{
                background: isDark
                  ? 'linear-gradient(180deg, rgba(11, 16, 52, 0.96) 0%, rgba(18, 23, 66, 0.80) 62%, rgba(13, 18, 56, 0) 100%)'
                  : 'linear-gradient(180deg, #1D1E44 0%, #1D1E44 52%, rgba(29, 30, 68, 0.48) 78%, rgba(29, 30, 68, 0) 100%)',
              }}
            >
              {/* Feathered Campus Photo */}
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
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-[58%_48%]"
                  />
                </div>
              </div>

              {/* Top Bar */}
              <div className="relative z-30 flex items-center justify-between px-4 pt-2 pb-1">
                <UecLogo size="sm" />

                <div className="flex items-center gap-2.5">
                  <div className="text-right leading-[1.22] font-sans drop-shadow-[0_1px_4px_rgba(0,0,0,0.55)]">
                    <div className="text-[10.5px] font-semibold text-white/95">
                      {course.doctorName}
                    </div>
                    <div className="text-[10.5px] font-semibold text-white/95 tabular-nums">
                      Faculty ID {activeCourseId} · {course.courseCode}
                    </div>
                    <div className="text-[10px] font-semibold text-[#F5E2AC]">
                      {course.shortTitle}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={openOutlookComposer}
                      aria-label={
                        unreadMailCount > 0
                          ? `Outlook Mail, ${unreadMailCount} unread messages`
                          : 'Outlook Mail — Message Students'
                      }
                      className="relative h-[40px] px-2.5 rounded-full border border-white/25 bg-[#1D1E44]/80 backdrop-blur-sm text-[#F5E2AC] flex items-center gap-1.5 shrink-0 shadow-md hover:bg-[#31214F] transition-colors cursor-pointer"
                    >
                      <Mail className="w-4 h-4 shrink-0" strokeWidth={2.1} />
                      <span className="text-[11px] font-sans font-bold leading-none">
                        Outlook
                      </span>
                      {unreadMailCount > 0 && (
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full bg-[#38BDF8] shrink-0"
                        />
                      )}
                    </button>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowMenuPopover((prev) => !prev)}
                        aria-label="Doctor account menu"
                        className="w-[44px] h-[44px] rounded-full border border-white/30 bg-[#31214F] text-[#F5E2AC] font-serif font-bold text-[14px] flex items-center justify-center shrink-0 shadow-md cursor-pointer"
                      >
                        DR
                      </button>

                      {showMenuPopover && (
                        <div className="absolute right-0 mt-2 w-48 rounded-xl bg-[#1D1E44] border border-white/20 shadow-xl py-1.5 z-50">
                          <div className="px-3 py-1.5 border-b border-white/10 text-[11px] text-white/75">
                            {course.doctorName} · {course.courseCode}
                          </div>
                          <button
                            type="button"
                            onClick={openOutlookComposer}
                            className="w-full text-left px-3 py-2 text-[12.5px] font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            Outlook Mail ({unreadMailCount})
                          </button>
                          <button
                            type="button"
                            onClick={() => navigateTo('more')}
                            className="w-full text-left px-3 py-2 text-[12.5px] font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            Switch Course &amp; Theme
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowMenuPopover(false);
                              onSignOut();
                            }}
                            className="w-full text-left px-3 py-2 text-[12.5px] font-medium text-[#FCF3BF] hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            Sign out to Login
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Hero Headline */}
              <div className="relative z-20 flex flex-col justify-center flex-1 pl-4 pr-6 pb-2.5 max-w-[265px]">
                <h1
                  className="font-serif font-extrabold text-[clamp(22px,3.2dvh,28px)] leading-[1.06] tracking-[-0.01em] drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)] text-balance"
                  style={{ color: isDark ? '#F5E2AC' : '#F3E3C3' }}
                >
                  Welcome Doctor
                </h1>
                <p className="mt-1 text-[11.5px] font-sans font-semibold text-white/95 drop-shadow-[0_1px_5px_rgba(0,0,0,0.55)]">
                  {course.courseTitle} · {course.courseCode}
                </p>
                <p className="mt-0.5 text-[10px] font-sans text-white/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)] tabular-nums">
                  {course.lectures.length} Lectures · {course.students.length} Students
                </p>
              </div>
            </header>

            {/* Fixed Single-Screen Body */}
            <main className="flex-1 min-h-0 px-4 pt-2 pb-[82px] flex flex-col justify-between gap-2.5">
              {/* 1. Next Lecture Summary Card */}
              <section
                aria-label="Next scheduled lecture"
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
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-sans font-bold text-[var(--text-accent)]">
                    Next Lecture · {activeLecture.day}
                  </span>
                  <button
                    type="button"
                    onClick={() => openLectureAttendance(activeLecture.id, 'qr')}
                    className="text-[11px] font-sans font-semibold text-[var(--text-primary)] hover:opacity-75 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Lecture QR →
                  </button>
                </div>

                <div className="mt-1 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-[14px] font-sans font-extrabold text-[var(--text-primary)] leading-tight truncate">
                      {activeLecture.number} — {activeLecture.title}
                    </h2>
                    <p className="mt-0.5 text-[10.5px] font-sans font-medium text-[var(--text-secondary)] truncate tabular-nums">
                      {activeLecture.time} · {activeLecture.hall}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openLectureAttendance(activeLecture.id, 'qr')}
                    aria-label="Generate QR for next lecture"
                    className="w-[50px] h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 shrink-0 active:scale-95 transition-transform cursor-pointer"
                    style={{
                      background: isDark
                        ? 'linear-gradient(145deg, #3D306D 0%, #272052 100%)'
                        : '#FAF4E8',
                      border: isDark
                        ? '1px solid rgba(245, 226, 172, 0.42)'
                        : '1px solid var(--border-color)',
                      color: isDark ? '#F5E2AC' : '#1D1E44',
                    }}
                  >
                    <QrCode className="w-[19px] h-[19px]" strokeWidth={2} />
                    <span className="text-[9px] font-sans font-extrabold leading-none">QR</span>
                  </button>
                </div>
              </section>

              {/* 2. THE TWO PRIMARY OUTER ICONS ("ايقونتين برا") */}
              <section aria-label="Doctor main portal actions" className="grid grid-cols-2 gap-3 flex-1 min-h-0 max-h-[210px]">
                {/* Outer Icon 1: Sections & Lectures Explanation + Download/Publish Assignments & Files */}
                <button
                  type="button"
                  onClick={() => navigateTo('content')}
                  className="h-full min-h-[128px] rounded-[20px] p-3.5 flex flex-col items-center justify-center text-center gap-2.5 active:scale-[0.98] transition-transform cursor-pointer"
                  style={{
                    background: isDark
                      ? 'linear-gradient(155deg, rgba(39, 48, 114, 0.92) 0%, rgba(24, 30, 78, 0.96) 100%)'
                      : '#F3EBD8',
                    border: isDark
                      ? '1.5px solid rgba(196, 181, 253, 0.36)'
                      : '1.5px solid #7D6D86',
                    color: isDark ? '#F7F8FF' : '#2E2448',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div
                    className="w-12 h-12 rounded-[14px] flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: isDark
                        ? 'rgba(245, 226, 172, 0.14)'
                        : 'rgba(29, 30, 68, 0.08)',
                      color: isDark ? '#F5E2AC' : '#1D1E44',
                    }}
                  >
                    <FileUp className="w-6 h-6" strokeWidth={2.1} />
                  </div>
                  <div>
                    <span className="block text-[13.5px] font-sans font-extrabold leading-tight">
                      Sections &amp; Files
                    </span>
                  </div>
                </button>

                {/* Outer Icon 2: Lecture Attendance (Manual Roll + QR Generator) */}
                <button
                  type="button"
                  onClick={() => openLectureAttendance(activeLecture.id, 'qr')}
                  className="h-full min-h-[128px] rounded-[20px] p-3.5 flex flex-col items-center justify-center text-center gap-2.5 active:scale-[0.98] transition-transform cursor-pointer"
                  style={{
                    background: isDark
                      ? 'linear-gradient(155deg, rgba(68, 44, 102, 0.92) 0%, rgba(44, 28, 74, 0.96) 100%)'
                      : '#E4D1B0',
                    border: isDark
                      ? '1.5px solid rgba(245, 226, 172, 0.36)'
                      : '1.5px solid rgba(125, 109, 134, 0.55)',
                    color: isDark ? '#F7F8FF' : '#2E2448',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div
                    className="w-12 h-12 rounded-[14px] flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: isDark
                        ? 'rgba(245, 226, 172, 0.14)'
                        : 'rgba(29, 30, 68, 0.10)',
                      color: isDark ? '#F5E2AC' : '#1D1E44',
                    }}
                  >
                    <QrCode className="w-6 h-6" strokeWidth={2.1} />
                  </div>
                  <div>
                    <span className="block text-[13.5px] font-sans font-extrabold leading-tight">
                      Lecture Attendance
                    </span>
                  </div>
                </button>
              </section>

              {/* 3. Lectures Quick Strip */}
              <section aria-label="Course lectures" className="shrink-0 space-y-1.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif font-extrabold text-[14px] text-[var(--text-primary)] leading-tight">
                    Course Lectures
                  </h2>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {course.lectures.map((lec, idx) => (
                    <button
                      key={lec.id}
                      type="button"
                      onClick={() => openLectureAttendance(lec.id, 'qr')}
                      className="rounded-[12px] px-2.5 py-2 text-left active:scale-[0.97] transition-transform cursor-pointer"
                      style={{
                        backgroundColor: idx % 2 === 1 ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                        border:
                          idx % 2 === 1
                            ? '1px solid var(--border-accent-card)'
                            : '1px solid var(--border-color)',
                        boxShadow: 'var(--shadow-card)',
                      }}
                    >
                      <p className="text-[11px] font-sans font-extrabold text-[var(--text-primary)] truncate">
                        {lec.number}
                      </p>
                      <p className="text-[9.5px] font-sans font-semibold text-[var(--text-accent)] truncate">
                        {lec.day}
                      </p>
                      <p className="text-[9px] font-sans text-[var(--text-secondary)] truncate">
                        {lec.hall}
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            </main>
          </motion.div>
        )}

        {/* 2. ICON 1 SCREEN: SECTIONS EXPLANATION + UPLOAD ASSIGNMENTS & FILES FOR STUDENTS */}
        {activeView === 'content' && (
          <motion.div
            key="doc-content"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="min-h-screen min-h-dvh w-full pb-28"
          >
            {/* Header */}
            <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => navigateTo('home')}
                  aria-label="Back to Home"
                  className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight truncate">
                    Sections &amp; Files
                  </h1>
                  <p className="text-[11px] font-sans font-semibold text-[var(--text-accent-muted)] truncate">
                    {course.courseCode}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openUploadModal('Assignment', 'All Students')}
                className="min-h-[40px] px-3.5 rounded-xl text-[12px] font-sans font-bold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                }}
              >
                <Plus className="w-4 h-4" />
                <span>Upload File</span>
              </button>
            </div>

            {/* Interactive Tab Switch */}
            <div className="px-5 pb-4 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'sections', label: 'Section Explanations' },
                  { id: 'files', label: `Assignments & Files (${publishedFiles.length})` },
                  { id: 'lectures', label: 'Lecture Notes' },
                ] as const
              ).map((tab) => {
                const active = contentTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setContentTab(tab.id)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-full text-[11.5px] font-sans font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--pill-active-bg)',
                            color: 'var(--pill-active-text)',
                            boxShadow: 'var(--shadow-card)',
                          }
                        : {
                            backgroundColor: 'var(--pill-inactive-bg)',
                            border: '1px solid var(--pill-inactive-border)',
                            color: 'var(--pill-inactive-text)',
                          }
                    }
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="px-5 space-y-3.5">
              {/* TAB 1: SECTION EXPLANATIONS (شرح السكاشن) */}
              {contentTab === 'sections' && (
                <>
                  {course.sectionExplanations.map((sec, idx) => (
                    <article
                      key={sec.id}
                      className="rounded-[18px] p-4 space-y-2.5"
                      style={{
                        backgroundColor: idx % 2 === 1 ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                        border:
                          idx % 2 === 1
                            ? '1px solid var(--border-accent-card)'
                            : '1px solid var(--border-color)',
                        boxShadow: 'var(--shadow-card)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)]">
                            {sec.sectionName} · {sec.week}
                          </p>
                          <h2 className="mt-0.5 text-[15px] font-sans font-bold text-[var(--text-primary)] leading-snug">
                            {sec.topicTitle}
                          </h2>
                        </div>
                      </div>

                      <div
                        className="pt-2.5 flex items-center justify-between gap-2"
                        style={{ borderTop: '1px solid var(--border-color)' }}
                      >
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-sans font-semibold text-[var(--text-primary)] truncate">
                            {sec.fileName}
                          </p>
                          <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                            {sec.fileSize} · Ready for Students
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewItem({
                                title: sec.topicTitle,
                                subtitle: `${course.courseCode} · ${sec.sectionName} · ${sec.week}`,
                                fileName: sec.fileName,
                                fileSize: sec.fileSize,
                                bodyText: sec.summary,
                              })
                            }
                            className="min-h-[38px] px-3 rounded-[10px] text-[11.5px] font-sans font-bold cursor-pointer whitespace-nowrap shrink-0"
                            style={{
                              backgroundColor: 'var(--btn-secondary-bg)',
                              color: 'var(--btn-secondary-text)',
                            }}
                          >
                            Open Guide
                          </button>

                          <button
                            type="button"
                            onClick={() => openUploadModal('Assignment', sec.sectionName)}
                            className="min-h-[38px] px-3 rounded-[10px] text-[11.5px] font-sans font-bold cursor-pointer whitespace-nowrap shrink-0"
                            style={{
                              backgroundColor: 'var(--btn-primary-bg)',
                              color: 'var(--btn-primary-text)',
                            }}
                          >
                            Post Task
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </>
              )}

              {/* TAB 2: PUBLISHED ASSIGNMENTS & STUDENT FILES (تنزيل اسايمنت وملفات للطلاب) */}
              {contentTab === 'files' && (
                <>
                  <div
                    className="rounded-[18px] p-4 flex items-center justify-between gap-3"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <div className="min-w-0">
                      <h2 className="text-[14px] font-sans font-bold text-[var(--text-primary)]">
                        Publish File or Assignment
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => openUploadModal('Assignment', 'All Students')}
                      className="min-h-[44px] px-4 rounded-[11px] text-[12px] font-sans font-bold shrink-0 whitespace-nowrap cursor-pointer"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }}
                    >
                      Add New
                    </button>
                  </div>

                  {publishedFiles.length === 0 ? (
                    <div
                      className="rounded-[18px] p-6 text-center space-y-1.5"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <FileText className="w-7 h-7 text-[var(--text-accent)] mx-auto" />
                      <p className="text-[14px] font-sans font-bold text-[var(--text-primary)]">
                        No files published yet
                      </p>
                      <p className="text-[12px] font-sans text-[var(--text-secondary)]">
                        Tap Upload File to publish your first assignment or lecture deck.
                      </p>
                    </div>
                  ) : (
                    publishedFiles.map((item, idx) => (
                      <div
                        key={item.id}
                        className="rounded-[18px] p-4 space-y-2"
                        style={{
                          backgroundColor: idx % 2 === 1 ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                          border:
                            idx % 2 === 1
                              ? '1px solid var(--border-accent-card)'
                              : '1px solid var(--border-color)',
                          boxShadow: 'var(--shadow-card)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)]">
                              {item.category} · {item.targetGroup}
                              {item.dueDate ? ` · Due ${item.dueDate}` : ''}
                            </p>
                            <h3 className="mt-0.5 text-[14.5px] font-sans font-bold text-[var(--text-primary)] leading-snug">
                              {item.title}
                            </h3>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteFile(item.id)}
                            aria-label={`Delete ${item.title}`}
                            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--status-danger-text)] cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div
                          className="pt-2 flex items-center justify-between gap-2"
                          style={{ borderTop: '1px solid var(--border-color)' }}
                        >
                          <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate tabular-nums">
                            {item.fileName} · {item.fileSize} · {item.uploadedAt}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewItem({
                                title: item.title,
                                subtitle: `${course.courseCode} · ${item.category} · ${item.targetGroup}`,
                                fileName: item.fileName,
                                fileSize: item.fileSize,
                                bodyText: item.dueDate
                                  ? `Published to ${item.targetGroup}. Submission deadline: ${item.dueDate}.`
                                  : `Published to ${item.targetGroup} on ${item.uploadedAt}. Available for all enrolled students to download.`,
                              })
                            }
                            className="min-h-[36px] px-3 rounded-[9px] text-[11.5px] font-sans font-bold shrink-0 cursor-pointer"
                            style={{
                              backgroundColor: 'var(--btn-secondary-bg)',
                              color: 'var(--btn-secondary-text)',
                            }}
                          >
                            Preview
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </>
              )}

              {/* TAB 3: LECTURE SUMMARIES */}
              {contentTab === 'lectures' && (
                <>
                  {course.lectures.map((lec, idx) => (
                    <article
                      key={lec.id}
                      className="rounded-[18px] p-4 space-y-2.5"
                      style={{
                        backgroundColor: idx % 2 === 1 ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                        border:
                          idx % 2 === 1
                            ? '1px solid var(--border-accent-card)'
                            : '1px solid var(--border-color)',
                        boxShadow: 'var(--shadow-card)',
                      }}
                    >
                      <div>
                        <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)] tabular-nums">
                          {lec.number} · {lec.day} · {lec.time} · {lec.hall}
                        </p>
                        <h2 className="mt-0.5 text-[15px] font-sans font-bold text-[var(--text-primary)] leading-snug">
                          {lec.title}
                        </h2>
                      </div>

                      <ul className="space-y-1 text-[11.5px] font-sans text-[var(--text-primary)] list-disc list-inside">
                        {lec.keyPoints.map((pt) => (
                          <li key={pt} className="leading-snug">
                            {pt}
                          </li>
                        ))}
                      </ul>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openUploadModal('Lecture Slides', lec.number)}
                          className="min-h-[40px] rounded-[11px] text-[11.5px] font-sans font-bold cursor-pointer"
                          style={{
                            backgroundColor: 'var(--btn-primary-bg)',
                            color: 'var(--btn-primary-text)',
                          }}
                        >
                          Upload Slides
                        </button>
                        <button
                          type="button"
                          onClick={() => openLectureAttendance(lec.id, 'qr')}
                          className="min-h-[40px] rounded-[11px] text-[11.5px] font-sans font-semibold cursor-pointer"
                          style={{
                            backgroundColor: 'var(--btn-secondary-bg)',
                            color: 'var(--btn-secondary-text)',
                          }}
                        >
                          Lecture QR &amp; Roll
                        </button>
                      </div>
                    </article>
                  ))}
                </>
              )}
            </div>
          </motion.div>
        )}

        {/* 3. ICON 2 SCREEN: LECTURE ATTENDANCE (MANUAL + QR GENERATOR PER LECTURE) */}
        {activeView === 'attendance' && (
          <motion.div
            key="doc-attendance"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="min-h-screen min-h-dvh w-full pb-28"
          >
            {/* Header */}
            <div className="px-5 pt-5 pb-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                aria-label="Back to Home"
                className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight truncate">
                  Lecture Attendance
                </h1>
                <p className="text-[11px] font-sans font-semibold text-[var(--text-accent-muted)] truncate">
                  {course.courseCode} · Manual Roll &amp; QR Generator
                </p>
              </div>
            </div>

            {/* Lecture Selector Tabs */}
            <div className="px-5 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
              {course.lectures.map((lec) => {
                const isSelected = lec.id === activeLecture.id;
                return (
                  <button
                    key={lec.id}
                    type="button"
                    onClick={() => {
                      setSelectedLectureIdByCourse((prev) => ({
                        ...prev,
                        [activeCourseId]: lec.id,
                      }));
                      setQrNotice(null);
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-full text-[12px] font-sans font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--pill-active-bg)',
                            color: 'var(--pill-active-text)',
                          }
                        : {
                            backgroundColor: 'var(--pill-inactive-bg)',
                            border: '1px solid var(--pill-inactive-border)',
                            color: 'var(--pill-inactive-text)',
                          }
                    }
                  >
                    {lec.number}
                  </button>
                );
              })}
            </div>

            <div className="px-5 space-y-3.5">
              {/* Selected Lecture Details & Mode Switcher */}
              <div
                className="rounded-[18px] p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div>
                  <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)] tabular-nums">
                    {activeLecture.day} · {activeLecture.time} · {activeLecture.hall}
                  </p>
                  <h2 className="mt-0.5 text-[15.5px] font-sans font-extrabold text-[var(--text-primary)]">
                    {activeLecture.number}: {activeLecture.title}
                  </h2>
                </div>

                {/* Segmented Switch: QR Generate vs Manual Roll */}
                <div
                  role="tablist"
                  aria-label="Attendance recording mode"
                  className="grid grid-cols-2 gap-1.5 p-1 rounded-[13px]"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={attendanceMode === 'qr'}
                    onClick={() => setAttendanceMode('qr')}
                    className="min-h-[40px] rounded-[10px] px-3 flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold transition-all cursor-pointer whitespace-nowrap"
                    style={
                      attendanceMode === 'qr'
                        ? {
                            backgroundColor: 'var(--pill-active-bg)',
                            color: 'var(--pill-active-text)',
                            boxShadow: 'var(--shadow-card)',
                          }
                        : {
                            backgroundColor: 'transparent',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    <QrCode className="w-4 h-4 shrink-0" />
                    <span>QR Generator</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={attendanceMode === 'manual'}
                    onClick={() => setAttendanceMode('manual')}
                    className="min-h-[40px] rounded-[10px] px-3 flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold transition-all cursor-pointer whitespace-nowrap"
                    style={
                      attendanceMode === 'manual'
                        ? {
                            backgroundColor: 'var(--pill-active-bg)',
                            color: 'var(--pill-active-text)',
                            boxShadow: 'var(--shadow-card)',
                          }
                        : {
                            backgroundColor: 'transparent',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    <UserCheck className="w-4 h-4 shrink-0" />
                    <span>Manual ({presentCount}/{course.students.length})</span>
                  </button>
                </div>
              </div>

              {/* MODE A: LECTURE QR GENERATOR */}
              {attendanceMode === 'qr' && (
                <div
                  className="rounded-[22px] p-5 text-center space-y-4"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div>
                    <p className="text-[11px] font-sans font-bold text-[var(--text-accent)]">
                      Active Attendance Code · {course.courseCode}
                    </p>
                    <p className="mt-0.5 text-[12px] font-sans text-[var(--text-secondary)]">
                      Students scan this QR code inside {activeLecture.hall} to log presence for{' '}
                      {activeLecture.number}.
                    </p>
                  </div>

                  <LectureQrSvg seed={getLectureQrValue(activeLecture)} />

                  <div
                    className="rounded-[12px] px-3 py-2 text-[11.5px] font-mono font-semibold text-[var(--text-accent)] break-all"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    {getLectureQrValue(activeLecture)}
                  </div>

                  {qrNotice && (
                    <p
                      role="status"
                      className="text-[11.5px] font-sans font-semibold text-[var(--status-text)]"
                    >
                      {qrNotice}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleGenerateNewQr(activeLecture)}
                      className="min-h-[44px] rounded-[11px] text-[12px] font-sans font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }}
                    >
                      <RefreshCw className="w-4 h-4 shrink-0" />
                      <span>Generate New QR</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAttendanceMode('manual')}
                      className="min-h-[44px] rounded-[11px] text-[12px] font-sans font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: 'var(--btn-secondary-bg)',
                        color: 'var(--btn-secondary-text)',
                      }}
                    >
                      <UserCheck className="w-4 h-4 shrink-0" />
                      <span>Manual Roll</span>
                    </button>
                  </div>
                </div>
              )}

              {/* MODE B: MANUAL LECTURE ATTENDANCE */}
              {attendanceMode === 'manual' && (
                <div className="space-y-2.5">
                  <div
                    className="rounded-[16px] p-3.5 flex items-center justify-between gap-2"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                      <span className="text-[13px] font-sans font-bold text-[var(--text-primary)] tabular-nums">
                        Present: {presentCount} / {course.students.length}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAllLectureAttendance(false)}
                        className="min-h-[34px] px-2.5 rounded-full text-[11px] font-sans font-semibold cursor-pointer whitespace-nowrap"
                        style={{
                          backgroundColor: 'var(--btn-secondary-bg)',
                          color: 'var(--btn-secondary-text)',
                        }}
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setAllLectureAttendance(true)}
                        className="min-h-[34px] px-3 rounded-full text-[11px] font-sans font-bold cursor-pointer whitespace-nowrap"
                        style={{
                          backgroundColor: 'var(--btn-primary-bg)',
                          color: 'var(--btn-primary-text)',
                        }}
                      >
                        Mark All Present
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {course.students.map((student, idx) => {
                      const isPresent = !!currentLectureAttendance[student.id];
                      return (
                        <div
                          key={student.id}
                          className="rounded-[15px] px-3.5 py-2.5 flex items-center justify-between gap-3"
                          style={{
                            backgroundColor:
                              idx % 2 === 1 ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                            border:
                              idx % 2 === 1
                                ? '1px solid var(--border-accent-card)'
                                : '1px solid var(--border-color)',
                            boxShadow: 'var(--shadow-card)',
                          }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-6 h-6 rounded-full text-[11px] font-sans font-bold flex items-center justify-center shrink-0 tabular-nums"
                              style={{
                                backgroundColor: 'var(--bg-subcard)',
                                color: 'var(--text-accent)',
                              }}
                            >
                              {idx + 1}
                            </span>
                            <span className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                              {student.name}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleStudentAttendance(student.id)}
                            className="min-h-[36px] px-3 rounded-full text-[11px] font-sans font-bold inline-flex items-center gap-1.5 shrink-0 transition-all cursor-pointer"
                            style={
                              isPresent
                                ? {
                                    backgroundColor: 'var(--status-bg)',
                                    border: '1px solid var(--status-border)',
                                    color: 'var(--status-text)',
                                  }
                                : {
                                    backgroundColor: 'var(--status-danger-bg)',
                                    border: '1px solid var(--status-danger-border)',
                                    color: 'var(--status-danger-text)',
                                  }
                            }
                          >
                            {isPresent ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Present</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Absent</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* 3B. DOCTOR OUTLOOK MAIL (SEND MESSAGE TO STUDENTS + INBOX) */}
        {activeView === 'outlook' && (
          <motion.div
            key="doc-outlook"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="min-h-screen min-h-dvh w-full pb-28"
          >
            {/* Header */}
            <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => navigateTo('home')}
                  aria-label="Back to Home"
                  className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight truncate">
                    Outlook Mail
                  </h1>
                  <p className="text-[11px] font-sans font-semibold text-[var(--text-accent-muted)] truncate">
                    {doctorEmail}
                  </p>
                </div>
              </div>

              {unreadMailCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllMailRead}
                  className="min-h-[36px] px-3 rounded-xl text-[11px] font-sans font-semibold cursor-pointer shrink-0 hover:opacity-80"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-accent)',
                  }}
                >
                  Mark all read
                </button>
              )}
            </div>

            <div className="px-5 space-y-4">
              {/* Compose & Send Outlook Message Card */}
              <section
                aria-label="Send Outlook message to students"
                className="rounded-[20px] p-4 space-y-3"
                style={{
                  background: isDark
                    ? 'linear-gradient(145deg, rgba(28, 44, 102, 0.94) 0%, rgba(44, 28, 86, 0.94) 100%)'
                    : 'var(--bg-card)',
                  border: isDark
                    ? '1px solid rgba(147, 197, 253, 0.28)'
                    : '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: isDark ? 'rgba(14, 116, 214, 0.22)' : '#E5EFFC',
                        border: isDark
                          ? '1px solid rgba(96, 165, 250, 0.35)'
                          : '1px solid #BFDBFE',
                        color: isDark ? '#93C5FD' : '#0F6CBD',
                      }}
                    >
                      <Mail className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-[14px] font-sans font-bold text-[var(--text-primary)] leading-tight">
                        Message Students via Outlook
                      </h2>
                      <p className="text-[10.5px] font-sans text-[var(--text-secondary)] truncate">
                        Microsoft Outlook · {course.courseCode} ({course.shortTitle})
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowMailComposer((v) => !v)}
                    className="min-h-[34px] px-2.5 py-1 rounded-full text-[11px] font-sans font-bold cursor-pointer shrink-0"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-accent)',
                    }}
                  >
                    {showMailComposer ? 'Hide Form' : 'New Message'}
                  </button>
                </div>

                {mailSentNotice && (
                  <div
                    role="status"
                    className="rounded-[12px] px-3 py-2 text-[11.5px] font-sans font-semibold flex items-center gap-2"
                    style={{
                      backgroundColor: 'var(--status-bg)',
                      border: '1px solid var(--status-border)',
                      color: 'var(--status-text)',
                    }}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{mailSentNotice}</span>
                  </div>
                )}

                {showMailComposer && (
                  <form onSubmit={handleSendOutlookMail} className="space-y-2.5 pt-1">
                    {/* Quick Recipient Chips */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      {[
                        `All ${course.courseCode} Students`,
                        `Group C2 Students`,
                        `${course.shortTitle} TA`,
                      ].map((preset) => {
                        const selected = mailTo === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              setMailTo(preset);
                              setMailError(null);
                            }}
                            className="min-h-[34px] px-2.5 py-1 rounded-full text-[10.5px] font-sans font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                            style={
                              selected
                                ? {
                                    backgroundColor: 'var(--pill-active-bg)',
                                    color: 'var(--pill-active-text)',
                                  }
                                : {
                                    backgroundColor: 'var(--pill-inactive-bg)',
                                    border: '1px solid var(--pill-inactive-border)',
                                    color: 'var(--pill-inactive-text)',
                                  }
                            }
                          >
                            {preset}
                          </button>
                        );
                      })}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor="doc-mail-to"
                          className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]"
                        >
                          To (Students / Email)
                        </label>
                        <select
                          aria-label="Pick individual student"
                          value=""
                          onChange={(e) => {
                            const picked = course.students.find((st) => st.id === e.target.value);
                            if (picked) {
                              setMailTo(`${picked.name} <${picked.id}@uec.edu>`);
                              setMailError(null);
                            }
                          }}
                          className="text-[10.5px] font-sans font-semibold bg-transparent text-[var(--text-accent)] focus:outline-none cursor-pointer"
                        >
                          <option value="">+ Pick student</option>
                          {course.students.map((st) => (
                            <option key={st.id} value={st.id} className="text-black">
                              {st.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        id="doc-mail-to"
                        type="text"
                        value={mailTo}
                        onChange={(e) => {
                          setMailTo(e.target.value);
                          setMailError(null);
                        }}
                        placeholder="All Students or student@uec.edu..."
                        className="w-full h-[38px] px-3 rounded-[10px] text-[12.5px] font-sans focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary-bg)]"
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="doc-mail-subject"
                        className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1"
                      >
                        Subject
                      </label>
                      <input
                        id="doc-mail-subject"
                        type="text"
                        value={mailSubject}
                        onChange={(e) => {
                          setMailSubject(e.target.value);
                          setMailError(null);
                        }}
                        placeholder={`e.g., ${course.shortTitle} Midterm Coverage & Slides`}
                        className="w-full h-[38px] px-3 rounded-[10px] text-[12.5px] font-sans focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary-bg)]"
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="doc-mail-body"
                        className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1"
                      >
                        Message
                      </label>
                      <textarea
                        id="doc-mail-body"
                        rows={3}
                        value={mailBody}
                        onChange={(e) => {
                          setMailBody(e.target.value);
                          setMailError(null);
                        }}
                        placeholder="Write your announcement or message for students..."
                        className="w-full p-3 rounded-[10px] text-[12.5px] font-sans focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary-bg)]"
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>

                    {mailError && (
                      <p role="alert" className="text-[11.5px] font-sans font-semibold text-[var(--status-danger-text)]">
                        {mailError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full h-[42px] rounded-[11px] text-[13px] font-sans font-bold flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }}
                    >
                      <Send className="w-4 h-4" />
                      <span>Send to Students via Outlook</span>
                    </button>
                  </form>
                )}
              </section>

              {/* Filter Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {(['All', 'Sent', 'Inbox', 'Unread'] as const).map((tab) => {
                  const active = mailFilter === tab;
                  const label =
                    tab === 'Sent'
                      ? `Sent (${sentMailCount})`
                      : tab === 'Unread'
                        ? `Unread (${unreadMailCount})`
                        : tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setMailFilter(tab)}
                      className="min-h-[34px] px-3.5 py-1 rounded-full text-[11.5px] font-sans font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--pill-active-bg)',
                              color: 'var(--pill-active-text)',
                              boxShadow: 'var(--shadow-card)',
                            }
                          : {
                              backgroundColor: 'var(--pill-inactive-bg)',
                              border: '1px solid var(--pill-inactive-border)',
                              color: 'var(--pill-inactive-text)',
                            }
                      }
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Messages Feed */}
              <div className="space-y-2.5">
                {filteredMail.length === 0 ? (
                  <div
                    className="rounded-[18px] p-5 text-center space-y-1"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <CheckCircle2 className="w-7 h-7 text-[var(--status-text)] mx-auto" />
                    <p className="text-[14px] font-sans font-bold text-[var(--text-primary)]">
                      No messages in {mailFilter}
                    </p>
                  </div>
                ) : (
                  filteredMail.map((msg, idx) => {
                    const isAccent = idx % 2 === 1;
                    const isExpanded = expandedMailId === msg.id;
                    const isSent = msg.folder === 'sent';
                    return (
                      <div
                        key={msg.id}
                        className="rounded-[18px] overflow-hidden transition-all"
                        style={{
                          backgroundColor: isAccent ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                          border: msg.unread
                            ? isDark
                              ? '1px solid rgba(245, 226, 172, 0.34)'
                              : '1.5px solid var(--btn-primary-bg)'
                            : isAccent
                              ? '1px solid var(--border-accent-card)'
                              : '1px solid var(--border-color)',
                          boxShadow: 'var(--shadow-card)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (msg.unread) handleMarkMailRead(msg.id);
                            setExpandedMailId((curr) => (curr === msg.id ? null : msg.id));
                          }}
                          className="w-full text-left p-3.5 flex items-start gap-3 cursor-pointer"
                        >
                          <div
                            className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-sans font-bold shrink-0 mt-0.5"
                            style={{
                              backgroundColor: isSent
                                ? 'var(--status-bg)'
                                : msg.unread
                                  ? 'var(--btn-primary-bg)'
                                  : 'var(--bg-subcard)',
                              color: isSent
                                ? 'var(--status-text)'
                                : msg.unread
                                  ? 'var(--btn-primary-text)'
                                  : 'var(--text-accent)',
                              border: '1px solid var(--border-color)',
                            }}
                          >
                            {isSent ? (
                              <Send className="w-3.5 h-3.5" />
                            ) : (
                              msg.sender
                                .split(' ')
                                .slice(0, 2)
                                .map((w) => w[0])
                                .join('')
                                .toUpperCase()
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[12px] font-sans font-bold text-[var(--text-primary)] truncate">
                                {isSent ? `To: ${msg.recipient}` : msg.sender}
                              </span>
                              <span className="text-[10.5px] font-sans text-[var(--text-secondary)] shrink-0 tabular-nums">
                                {msg.time}
                              </span>
                            </div>

                            <h3 className="mt-0.5 text-[13px] font-sans font-bold text-[var(--text-accent)] leading-snug">
                              {msg.subject}
                            </h3>

                            {!isExpanded && (
                              <p className="mt-1 text-[11.5px] font-sans text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                                {msg.preview}
                              </p>
                            )}
                          </div>

                          <span className="text-[var(--text-secondary)] shrink-0 mt-1">
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </span>
                        </button>

                        {isExpanded && (
                          <div
                            className="px-3.5 pb-3.5 pt-2.5 space-y-2.5"
                            style={{ borderTop: '1px solid var(--border-color)' }}
                          >
                            <div className="flex items-center justify-between gap-2 text-[10.5px] font-sans text-[var(--text-secondary)]">
                              <span className="truncate">
                                {isSent ? `To: ${msg.recipient}` : `From: ${msg.senderEmail}`}
                              </span>
                              <span className="text-[10.5px] font-semibold text-[var(--text-accent)] shrink-0">
                                {msg.category}
                              </span>
                            </div>

                            <p className="text-[12px] font-sans text-[var(--text-primary)] leading-relaxed whitespace-pre-line">
                              {msg.body}
                            </p>

                            {!isSent && (
                              <button
                                type="button"
                                onClick={() => handleReplyMail(msg)}
                                className="px-3 py-1.5 rounded-[9px] text-[11px] font-sans font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                style={{
                                  backgroundColor: 'var(--btn-secondary-bg)',
                                  color: 'var(--btn-secondary-text)',
                                }}
                              >
                                <Reply className="w-3.5 h-3.5" />
                                <span>Reply via Outlook</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* 4. DOCTOR HUB / COURSE SWITCHER & THEME */}
        {activeView === 'more' && (
          <motion.div
            key="doc-more"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="min-h-screen min-h-dvh w-full pb-28"
          >
            <div className="px-5 pt-5 pb-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                aria-label="Back to Home"
                className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
                Faculty Hub
              </h1>
            </div>

            <div className="px-5 space-y-4">
              <div
                className="rounded-[18px] p-4 flex items-center gap-3.5"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center font-serif font-bold text-[16px] shrink-0"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  DR
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[15px] font-sans font-bold text-[var(--text-primary)] truncate">
                    {course.doctorName}
                  </h2>
                  <p className="text-[11.5px] font-sans text-[var(--text-accent-muted)] tabular-nums">
                    ID {activeCourseId} · {course.courseCode} ({course.courseTitle})
                  </p>
                  <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate">
                    {course.office}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={openOutlookComposer}
                className="w-full rounded-[16px] p-4 flex items-center justify-between gap-3 cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-card-accent)',
                  border: '1px solid var(--border-accent-card)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Mail className="w-5 h-5 text-[var(--text-accent)] shrink-0" />
                  <span className="text-left min-w-0">
                    <span className="block text-[13.5px] font-sans font-bold text-[var(--text-primary)]">
                      Outlook Mail ({unreadMailCount})
                    </span>
                    <span className="block text-[11px] font-sans text-[var(--text-secondary)] truncate">
                      Send announcements &amp; messages to students
                    </span>
                  </span>
                </span>
                <Send className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
              </button>

              {/* Switch Managed Course */}
              <div
                className="rounded-[18px] p-4 space-y-2.5"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <p className="text-[11px] font-sans font-bold text-[var(--text-accent-muted)]">
                  Assigned Courses
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(DOCTOR_COURSES) as DoctorAccountId[]).map((cid) => {
                    const item = DOCTOR_COURSES[cid];
                    const selected = cid === activeCourseId;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => setActiveCourseId(cid)}
                        className="min-h-[44px] rounded-[12px] px-3 py-2 text-left transition-all cursor-pointer"
                        style={
                          selected
                            ? {
                                backgroundColor: 'var(--pill-active-bg)',
                                color: 'var(--pill-active-text)',
                              }
                            : {
                                backgroundColor: 'var(--bg-subcard)',
                                border: '1px solid var(--border-color)',
                                color: 'var(--text-primary)',
                              }
                        }
                      >
                        <p className="text-[12px] font-sans font-bold leading-tight">
                          {item.courseCode}
                        </p>
                        <p className="text-[10px] font-sans opacity-80 truncate">
                          {item.shortTitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Theme Switcher */}
              <div
                className="rounded-[18px] p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-sans font-bold text-[var(--text-accent-muted)]">
                      Appearance
                    </p>
                    <h3 className="text-[13.5px] font-sans font-bold text-[var(--text-primary)]">
                      App Theme Mode
                    </h3>
                  </div>
                  <span className="text-[11px] font-sans font-semibold text-[var(--text-accent)]">
                    {theme === 'light' ? 'Light Active' : 'Dark Active'}
                  </span>
                </div>

                <div
                  role="group"
                  aria-label="Select theme mode"
                  className="grid grid-cols-2 gap-1.5 p-1 rounded-[14px]"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    aria-pressed={theme === 'light'}
                    className="h-[42px] rounded-[11px] px-3 flex items-center justify-center gap-2 text-[12px] font-sans font-bold transition-all cursor-pointer"
                    style={
                      theme === 'light'
                        ? {
                            backgroundColor: 'var(--pill-active-bg)',
                            color: 'var(--pill-active-text)',
                            boxShadow: 'var(--shadow-card)',
                          }
                        : {
                            backgroundColor: 'transparent',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    <Sun className="w-4 h-4" />
                    <span>Light Mode</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    aria-pressed={theme === 'dark'}
                    className="h-[42px] rounded-[11px] px-3 flex items-center justify-center gap-2 text-[12px] font-sans font-bold transition-all cursor-pointer"
                    style={
                      theme === 'dark'
                        ? {
                            backgroundColor: 'var(--pill-active-bg)',
                            color: 'var(--pill-active-text)',
                            boxShadow: 'var(--shadow-card)',
                          }
                        : {
                            backgroundColor: 'transparent',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    <Moon className="w-4 h-4" />
                    <span>Dark Mode</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={onSignOut}
                className="w-full h-[46px] rounded-[12px] font-sans font-semibold text-[13px] flex items-center justify-center gap-2 transition-opacity hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: 'var(--status-danger-bg)',
                  border: '1px solid var(--status-danger-border)',
                  color: 'var(--status-danger-text)',
                }}
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out to Login</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: UPLOAD ASSIGNMENT OR COURSE FILE FOR STUDENTS */}
      <AnimatePresence>
        {showUploadModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowUploadModal(false)}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end justify-center"
          >
            <motion.form
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 36, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handlePublishFile}
              className="w-full max-w-[430px] rounded-t-[26px] p-5 pb-8 space-y-3.5"
              style={{
                backgroundColor: 'var(--bg-card-solid)',
                borderTop: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-sans font-bold text-[var(--text-accent)]">
                    {course.courseCode} · Publish to Students
                  </p>
                  <h3 className="font-serif font-bold text-[18px] text-[var(--text-primary)]">
                    Upload File or Assignment
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  aria-label="Close upload modal"
                  className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {DOCTOR_FILE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFileCategory(cat)}
                    className="min-h-[34px] px-3 py-1 rounded-full text-[11px] font-sans font-semibold cursor-pointer whitespace-nowrap"
                    style={
                      fileCategory === cat
                        ? {
                            backgroundColor: 'var(--pill-active-bg)',
                            color: 'var(--pill-active-text)',
                          }
                        : {
                            backgroundColor: 'var(--pill-inactive-bg)',
                            border: '1px solid var(--pill-inactive-border)',
                            color: 'var(--pill-inactive-text)',
                          }
                    }
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="doc-upload-target"
                    className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1"
                  >
                    Target Audience
                  </label>
                  <select
                    id="doc-upload-target"
                    value={fileTargetGroup}
                    onChange={(e) => setFileTargetGroup(e.target.value)}
                    className="w-full h-[40px] px-2.5 rounded-[10px] text-[12px] font-sans focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value="All Students" className="text-black">
                      All Students
                    </option>
                    {course.sectionExplanations.map((sec) => (
                      <option key={sec.id} value={sec.sectionName} className="text-black">
                        {sec.sectionName}
                      </option>
                    ))}
                    {course.lectures.map((lec) => (
                      <option key={lec.id} value={lec.number} className="text-black">
                        {lec.number}
                      </option>
                    ))}
                  </select>
                </div>

                {fileCategory === 'Assignment' && (
                  <div>
                    <label
                      htmlFor="doc-upload-due"
                      className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1"
                    >
                      Deadline
                    </label>
                    <input
                      id="doc-upload-due"
                      type="text"
                      value={fileDueDate}
                      onChange={(e) => setFileDueDate(e.target.value)}
                      placeholder="Nov 26 · 23:59"
                      className="w-full h-[40px] px-2.5 rounded-[10px] text-[12px] font-sans focus:outline-none"
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="doc-upload-title"
                  className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1"
                >
                  Title
                </label>
                <input
                  id="doc-upload-title"
                  type="text"
                  value={fileTitle}
                  onChange={(e) => {
                    setFileTitle(e.target.value);
                    setUploadError(null);
                  }}
                  placeholder="e.g., Assignment 4 — Practice Sheet"
                  className="w-full h-[42px] px-3 rounded-[10px] text-[13px] font-sans focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  id="doc-file-picker"
                  type="file"
                  onChange={handlePickFile}
                  className="sr-only"
                />
                <label
                  htmlFor="doc-file-picker"
                  className="w-full min-h-[76px] rounded-[12px] border border-dashed flex flex-col items-center justify-center gap-1 px-4 py-3 text-center cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    borderColor: 'var(--pill-inactive-border)',
                  }}
                >
                  <Upload className="w-5 h-5 text-[var(--text-accent)]" />
                  <span className="text-[12px] font-sans font-semibold text-[var(--text-primary)] truncate max-w-full">
                    {pickedFile
                      ? `${pickedFile.name} (${pickedFile.size})`
                      : 'Tap to attach PDF, Slides, or Document'}
                  </span>
                </label>
              </div>

              {uploadError && (
                <p className="text-[11.5px] font-sans font-semibold text-[var(--status-danger-text)]">
                  {uploadError}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-[44px] rounded-[12px] text-[13px] font-sans font-bold cursor-pointer"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                }}
              >
                Publish to Students
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: PREVIEW MATERIAL */}
      <AnimatePresence>
        {previewItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewItem(null)}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end justify-center"
          >
            <motion.div
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 36, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] rounded-t-[26px] p-5 pb-8 space-y-3"
              style={{
                backgroundColor: 'var(--bg-card-solid)',
                borderTop: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-sans font-bold text-[var(--text-accent)]">
                    {previewItem.subtitle}
                  </p>
                  <h3 className="mt-0.5 font-serif font-bold text-[18px] text-[var(--text-primary)]">
                    {previewItem.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  aria-label="Close preview"
                  className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div
                className="rounded-[14px] p-3.5 space-y-2"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <p className="text-[12px] font-sans font-bold text-[var(--text-accent)]">
                  {previewItem.fileName} ({previewItem.fileSize})
                </p>
                <p className="text-[12.5px] font-sans text-[var(--text-secondary)] leading-relaxed">
                  {previewItem.bodyText}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="w-full h-[44px] rounded-[12px] text-[13px] font-sans font-bold cursor-pointer"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                }}
              >
                Done
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fixed Bottom Navigation Dock */}
      <nav
        aria-label="Doctor bottom navigation"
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
            aria-current={activeView === 'home' ? 'page' : undefined}
            className="flex flex-col items-center justify-center cursor-pointer focus:outline-none"
          >
            {activeView === 'home' ? (
              <div
                className="rounded-[18px] px-4 py-1.5 flex flex-col items-center justify-center shadow-sm"
                style={{
                  backgroundColor: 'var(--nav-active-bg)',
                  color: 'var(--nav-active-text)',
                }}
              >
                <Home className="w-[19px] h-[19px]" strokeWidth={2.2} fill="currentColor" />
                <span className="mt-0.5 text-[10px] font-sans font-semibold leading-none">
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

          {/* Content & Files */}
          <button
            type="button"
            onClick={() => navigateTo('content')}
            aria-current={activeView === 'content' ? 'page' : undefined}
            className="flex flex-col items-center justify-center cursor-pointer focus:outline-none"
          >
            {activeView === 'content' ? (
              <div
                className="rounded-[18px] px-3.5 py-1.5 flex flex-col items-center justify-center shadow-sm"
                style={{
                  backgroundColor: 'var(--nav-active-bg)',
                  color: 'var(--nav-active-text)',
                }}
              >
                <BookOpen className="w-[19px] h-[19px]" strokeWidth={2.2} />
                <span className="mt-0.5 text-[9.5px] font-sans font-semibold leading-none">
                  Files
                </span>
              </div>
            ) : (
              <div
                className="min-h-[48px] flex flex-col items-center justify-center gap-1 hover:opacity-75 transition-opacity"
                style={{ color: 'var(--nav-inactive-text)' }}
              >
                <BookOpen className="w-[20px] h-[20px]" strokeWidth={1.95} />
                <span className="text-[9.5px] font-sans font-semibold leading-none">Files</span>
              </div>
            )}
          </button>

          {/* Center Lecture QR Generator Button */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => openLectureAttendance(activeLecture.id, 'qr')}
              aria-label="Lecture QR Generator"
              aria-current={
                activeView === 'attendance' && attendanceMode === 'qr' ? 'page' : undefined
              }
              className="w-[62px] h-[62px] -mt-6 rounded-full border-[4px] shadow-[0_4px_12px_rgba(29,30,68,0.22)] flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all cursor-pointer focus:outline-none"
              style={{
                borderColor: 'var(--nav-scan-border)',
                backgroundColor:
                  activeView === 'attendance' && attendanceMode === 'qr'
                    ? isDark
                      ? '#F5E2AC'
                      : '#1D1E44'
                    : 'var(--nav-scan-bg)',
                color:
                  activeView === 'attendance' && attendanceMode === 'qr'
                    ? isDark
                      ? '#171936'
                      : '#FAEEBE'
                    : 'var(--nav-scan-text)',
                boxShadow: isDark
                  ? '0 6px 18px rgba(4, 6, 22, 0.65), 0 0 0 1px rgba(245, 226, 172, 0.28)'
                  : undefined,
              }}
            >
              <QrCode className="w-[22px] h-[22px]" strokeWidth={2} />
              <span className="text-[9px] font-sans font-bold leading-none tracking-wide">
                Lec QR
              </span>
            </button>
          </div>

          {/* Manual Attendance */}
          <button
            type="button"
            onClick={() => openLectureAttendance(activeLecture.id, 'manual')}
            aria-current={
              activeView === 'attendance' && attendanceMode === 'manual' ? 'page' : undefined
            }
            className="flex flex-col items-center justify-center cursor-pointer focus:outline-none"
          >
            {activeView === 'attendance' && attendanceMode === 'manual' ? (
              <div
                className="rounded-[18px] px-3 py-1.5 flex flex-col items-center justify-center shadow-sm"
                style={{
                  backgroundColor: 'var(--nav-active-bg)',
                  color: 'var(--nav-active-text)',
                }}
              >
                <UserCheck className="w-[19px] h-[19px]" strokeWidth={2.2} />
                <span className="mt-0.5 text-[9.5px] font-sans font-semibold leading-none">
                  Roll
                </span>
              </div>
            ) : (
              <div
                className="min-h-[48px] flex flex-col items-center justify-center gap-1 hover:opacity-75 transition-opacity"
                style={{ color: 'var(--nav-inactive-text)' }}
              >
                <UserCheck className="w-[20px] h-[20px]" strokeWidth={1.95} />
                <span className="text-[9.5px] font-sans font-semibold leading-none">Roll</span>
              </div>
            )}
          </button>

          {/* More */}
          <button
            type="button"
            onClick={() => navigateTo('more')}
            aria-current={activeView === 'more' ? 'page' : undefined}
            className="flex flex-col items-center justify-center cursor-pointer focus:outline-none"
          >
            {activeView === 'more' ? (
              <div
                className="rounded-[18px] px-4 py-1.5 flex flex-col items-center justify-center shadow-sm"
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
