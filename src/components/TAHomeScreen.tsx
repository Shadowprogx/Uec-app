import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Eye,
  FileCheck2,
  FileText,
  FileUp,
  FolderLock,
  Home,
  Lock,
  LogOut,
  Mail,
  MapPin,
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
import {
  computeTaStudentTotal,
  scoreToLetter,
  TA_SUBJECTS,
  TaAccountId,
  TaAssignmentSubmission,
  TaFileAudience,
  TaFileCategory,
  TaSection,
  TaStudentGrade,
  TaSubjectConfig,
  TaUploadedFile,
} from '../data/taData';

interface TAHomeScreenProps {
  taId: TaAccountId;
  onSyncStudentGrade?: (courseCode: string, taGrade: TaStudentGrade) => void;
  onSignOut: () => void;
}

type TaView =
  | 'home'
  | 'sections'
  | 'qr'
  | 'attendance'
  | 'submissions'
  | 'grades'
  | 'student-grade-detail'
  | 'outlook'
  | 'more';

interface TaOutlookMail {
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
  category: 'Course' | 'Student' | 'Admin' | 'Sent';
}

function buildInitialTaMail(subject: TaSubjectConfig, taEmail: string): TaOutlookMail[] {
  const firstStudent = subject.students[0];
  const firstSection = subject.sections[0];
  return [
    {
      id: `ta-mail-1-${subject.id}`,
      folder: 'inbox',
      sender: `Dr. Hisham El-Masry`,
      senderEmail: `coordinator.${subject.courseCode.toLowerCase()}@uec.edu`,
      recipient: taEmail,
      subject: `${subject.courseCode}: Weekly Section & Quiz Rubric`,
      preview: `Please upload the solved sheet for ${firstSection.name} and record Quiz 2 grades before Thursday.`,
      body: `Dear TA,\n\nPlease make sure the ${subject.courseTitle} (${subject.courseCode}) practice sheet is uploaded for ${firstSection.name} and all Quiz 2 + assignment scores are updated in the grading sheet before Thursday 5:00 PM.`,
      time: '09:40 AM',
      unread: true,
      category: 'Course',
    },
    {
      id: `ta-mail-2-${subject.id}`,
      folder: 'inbox',
      sender: firstStudent.name,
      senderEmail: `${firstStudent.id}@uec.edu`,
      recipient: taEmail,
      subject: `Question on ${subject.shortTitle} Assignment`,
      preview: `Good morning, I uploaded my solution for ${firstSection.name} and wanted to confirm the deadline.`,
      body: `Hello TA,\n\nI just submitted my work for ${firstSection.name} (${subject.courseCode}). Could you confirm if we should also include the step-by-step derivations in the PDF upload?\n\nThank you,\n${firstStudent.name}`,
      time: 'Yesterday',
      unread: true,
      category: 'Student',
    },
    {
      id: `ta-mail-3-${subject.id}`,
      folder: 'inbox',
      sender: 'Academic Affairs Office',
      senderEmail: 'academics@uec.edu',
      recipient: taEmail,
      subject: `Attendance & Section Roster Synced (${subject.courseCode})`,
      preview: `All ${subject.sections.length} active sections and ${subject.students.length} enrolled students are verified.`,
      body: `Your teaching assistant roster for ${subject.courseTitle} (${subject.courseCode}) is synced for the semester across ${subject.sections.length} sections. QR and manual attendance logs remain active.`,
      time: 'Mon',
      unread: false,
      category: 'Admin',
    },
  ];
}

const STUDENT_FILE_CATEGORIES: TaFileCategory[] = ['Assignment', 'Quiz', 'Sheet', 'Solution'];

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

function SectionQrSvg({ seed }: { seed: string }) {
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
        className="w-[180px] h-[180px] block"
        role="img"
        aria-label={`Unique attendance QR code for ${seed}`}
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

interface UploadModalTarget {
  sectionName: string;
  audience: TaFileAudience;
}

interface PreviewFileInfo {
  title: string;
  fileName: string;
  fileSize: string;
  subtitle: string;
  bodyText: string;
}

export function TAHomeScreen({
  taId,
  onSyncStudentGrade,
  onSignOut,
}: TAHomeScreenProps) {
  const subject = TA_SUBJECTS[taId];
  const { theme, isDark, setTheme } = useTheme();

  const [activeView, setActiveView] = useState<TaView>('home');
  const [showMenuPopover, setShowMenuPopover] = useState(false);

  // Active section & unique QR tokens
  const [activeSectionId, setActiveSectionId] = useState<string>(subject.sections[0].id);
  const [sectionTokenBump, setSectionTokenBump] = useState<Record<string, number>>({});

  // Manual attendance map: sectionId -> studentId -> boolean
  const [attendanceBySection, setAttendanceBySection] = useState<
    Record<string, Record<string, boolean>>
  >(() => {
    const initial: Record<string, Record<string, boolean>> = {};
    subject.sections.forEach((sec, sIdx) => {
      const map: Record<string, boolean> = {};
      subject.students.forEach((st, idx) => {
        map[st.id] = (idx + sIdx) % 4 !== 3;
      });
      initial[sec.id] = map;
    });
    return initial;
  });

  // Full student grades (100-point breakdown) + selected student for full page detail
  const [grades, setGrades] = useState<Record<string, TaStudentGrade>>(subject.initialGrades);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(subject.students[0].id);
  const [gradesSavedNote, setGradesSavedNote] = useState<string | null>(null);

  // Per-section uploaded files (private TA files + student assignments/files)
  const [uploadedFiles, setUploadedFiles] = useState<TaUploadedFile[]>(subject.initialFiles);
  const [uploadTarget, setUploadTarget] = useState<UploadModalTarget | null>(null);
  const [fileTitle, setFileTitle] = useState('');
  const [fileCategory, setFileCategory] = useState<TaFileCategory>('Assignment');
  const [fileDueDate, setFileDueDate] = useState('Nov 25 · 23:59');
  const [pickedFile, setPickedFile] = useState<{ name: string; size: string } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Preview modal for ready section files & uploaded files
  const [previewFile, setPreviewFile] = useState<PreviewFileInfo | null>(null);

  // Student assignment submissions grading state
  const [submissions, setSubmissions] = useState<TaAssignmentSubmission[]>(
    subject.initialSubmissions
  );
  const [submissionFilter, setSubmissionFilter] = useState<'All' | 'Pending' | 'Graded'>('All');
  const [activeSubmissionPreview, setActiveSubmissionPreview] =
    useState<TaAssignmentSubmission | null>(null);

  const activeSection: TaSection =
    subject.sections.find((s) => s.id === activeSectionId) ?? subject.sections[0];

  const taEmail = `ta.${subject.courseCode.toLowerCase()}@uec.edu`;

  // TA Outlook Mail state (Inbox + Compose & Send)
  const [outlookMessages, setOutlookMessages] = useState<TaOutlookMail[]>(() =>
    buildInitialTaMail(subject, `ta.${subject.courseCode.toLowerCase()}@uec.edu`)
  );
  const [mailFilter, setMailFilter] = useState<'All' | 'Inbox' | 'Unread' | 'Sent'>('All');
  const [expandedMailId, setExpandedMailId] = useState<string | null>(
    `ta-mail-1-${subject.id}`
  );
  const [showMailComposer, setShowMailComposer] = useState(true);
  const [mailTo, setMailTo] = useState(`All ${subject.courseCode} Students`);
  const [mailSubject, setMailSubject] = useState('');
  const [mailBody, setMailBody] = useState('');
  const [mailError, setMailError] = useState<string | null>(null);
  const [mailSentNotice, setMailSentNotice] = useState<string | null>(null);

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

  const handleMarkMailRead = (id: string) => {
    setOutlookMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, unread: false } : m))
    );
  };

  const handleMarkAllMailRead = () => {
    setOutlookMessages((prev) => prev.map((m) => ({ ...m, unread: false })));
  };

  const handleReplyMail = (msg: TaOutlookMail) => {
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

    const newMsg: TaOutlookMail = {
      id: `ta-sent-${Date.now()}`,
      folder: 'sent',
      sender: `TA (${subject.shortTitle})`,
      senderEmail: taEmail,
      recipient: toClean,
      subject: subjClean,
      preview: bodyClean,
      body: bodyClean,
      time: 'Just now',
      unread: false,
      category: 'Sent',
    };

    setOutlookMessages((prev) => [newMsg, ...prev]);
    setExpandedMailId(newMsg.id);
    setMailSubject('');
    setMailBody('');
    setMailError(null);
    setMailSentNotice(`Message sent via Outlook to ${toClean}`);
  };

  const pendingSubmissionsCount = useMemo(
    () => submissions.filter((s) => s.status === 'Pending').length,
    [submissions]
  );

  const filteredSubmissions = useMemo(() => {
    if (submissionFilter === 'All') return submissions;
    return submissions.filter((s) => s.status === submissionFilter);
  }, [submissions, submissionFilter]);

  const getSectionQrValue = (sec: TaSection) => {
    const bump = sectionTokenBump[sec.id] ?? 0;
    return bump === 0 ? sec.qrSeed : `${sec.qrSeed}-T${bump}`;
  };

  const navigateTo = (view: TaView) => {
    setShowMenuPopover(false);
    setActiveView(view);
  };

  const openSectionQr = (sectionId: string) => {
    setActiveSectionId(sectionId);
    setActiveView('qr');
  };

  const openStudentGradeDetail = (studentId: string) => {
    setSelectedStudentId(studentId);
    setActiveView('student-grade-detail');
  };

  const toggleStudentAttendance = (studentId: string) => {
    setAttendanceBySection((prev) => {
      const currentSection = prev[activeSection.id] ?? {};
      return {
        ...prev,
        [activeSection.id]: {
          ...currentSection,
          [studentId]: !currentSection[studentId],
        },
      };
    });
  };

  const markAllPresent = () => {
    setAttendanceBySection((prev) => {
      const allPresent: Record<string, boolean> = {};
      subject.students.forEach((st) => {
        allPresent[st.id] = true;
      });
      return {
        ...prev,
        [activeSection.id]: allPresent,
      };
    });
  };

  const currentAttendance = attendanceBySection[activeSection.id] ?? {};
  const presentCount = subject.students.filter((st) => currentAttendance[st.id]).length;

  const handleGradeNumberInput = (
    studentId: string,
    field: Exclude<keyof TaStudentGrade, 'feedback'>,
    max: number,
    raw: string
  ) => {
    const val = raw === '' ? 0 : Math.min(max, Math.max(0, Number(raw) || 0));
    setGrades((prev) => {
      const updated: TaStudentGrade = {
        ...prev[studentId],
        [field]: val,
      };
      if (studentId === 's1') {
        onSyncStudentGrade?.(subject.courseCode, updated);
      }
      return {
        ...prev,
        [studentId]: updated,
      };
    });
    setGradesSavedNote('Saved');
  };

  const handleGradeFeedbackInput = (studentId: string, feedback: string) => {
    setGrades((prev) => {
      const updated: TaStudentGrade = {
        ...prev[studentId],
        feedback,
      };
      if (studentId === 's1') {
        onSyncStudentGrade?.(subject.courseCode, updated);
      }
      return {
        ...prev,
        [studentId]: updated,
      };
    });
    setGradesSavedNote('Saved');
  };

  const openUploadModal = (sectionName: string, audience: TaFileAudience) => {
    setUploadTarget({ sectionName, audience });
    setFileTitle('');
    setFileCategory(audience === 'private' ? 'Private Note' : 'Assignment');
    setFileDueDate('Nov 25 · 23:59');
    setPickedFile(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
    if (!uploadTarget) return;
    if (!fileTitle.trim()) {
      setUploadError('Please enter a title.');
      return;
    }
    if (!pickedFile) {
      setUploadError('Please choose a file from your device.');
      return;
    }

    const newItem: TaUploadedFile = {
      id: `ta-file-${Date.now()}`,
      title: fileTitle.trim(),
      category: uploadTarget.audience === 'private' ? 'Private Note' : fileCategory,
      audience: uploadTarget.audience,
      targetSection: uploadTarget.sectionName,
      fileName: pickedFile.name,
      fileSize: pickedFile.size,
      uploadedAt: 'Just now',
      dueDate:
        uploadTarget.audience === 'student' && fileCategory === 'Assignment'
          ? fileDueDate.trim() || undefined
          : undefined,
    };

    setUploadedFiles((prev) => [newItem, ...prev]);
    setUploadTarget(null);
  };

  const handleDeleteFile = (id: string) => {
    setUploadedFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleUpdateSubmission = (
    subId: string,
    studentId: string,
    scoreRaw: number,
    feedback: string,
    markGraded = false
  ) => {
    const clampedScore = Math.min(15, Math.max(0, scoreRaw));
    setSubmissions((prev) =>
      prev.map((s) =>
        s.id === subId
          ? {
              ...s,
              score: clampedScore,
              feedback,
              status: markGraded ? 'Graded' : s.status,
            }
          : s
      )
    );
    // Sync assignment grade directly into the student's detailed grade record
    setGrades((prev) => {
      const updated: TaStudentGrade = {
        ...prev[studentId],
        assignment: clampedScore,
        feedback: feedback || prev[studentId].feedback,
      };
      if (studentId === 's1') {
        onSyncStudentGrade?.(subject.courseCode, updated);
      }
      return {
        ...prev,
        [studentId]: updated,
      };
    });
  };

  const selectedStudentIndex = subject.students.findIndex((s) => s.id === selectedStudentId);
  const selectedStudent = subject.students[selectedStudentIndex] ?? subject.students[0];
  const selectedStudentGrade = grades[selectedStudent.id];
  const selectedStudentTotal = computeTaStudentTotal(selectedStudentGrade);
  const selectedStudentLetter = scoreToLetter(selectedStudentTotal);

  const isNavActive = (tab: TaView) =>
    activeView === tab ||
    (tab === 'grades' && activeView === 'student-grade-detail');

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
        {/* 1. TA HOME SCREEN */}
        {activeView === 'home' && (
          <motion.div
            key="ta-home"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col w-full h-full overflow-hidden"
          >
            {/* Unified Feathered Header with Welcome TA */}
            <header
              className="relative flex flex-col h-[clamp(182px,25.5dvh,222px)] w-full text-white shrink-0 overflow-hidden"
              style={{
                background: isDark
                  ? 'linear-gradient(180deg, rgba(11, 16, 52, 0.96) 0%, rgba(18, 23, 66, 0.80) 62%, rgba(13, 18, 56, 0) 100%)'
                  : 'linear-gradient(180deg, #1D1E44 0%, #1D1E44 52%, rgba(29, 30, 68, 0.48) 78%, rgba(29, 30, 68, 0) 100%)',
              }}
            >
              {/* Feathered University Campus Photo */}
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
                      <span className="text-white/75 font-medium">Course: </span>
                      {subject.shortTitle}
                    </div>
                    <div className="text-[10.5px] font-semibold text-white/95 tabular-nums">
                      <span className="text-white/75 font-medium">TA ID: </span>
                      {taId}
                    </div>
                    <div className="text-[10px] font-semibold text-[#F5E2AC]">
                      {subject.courseCode}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigateTo('outlook')}
                      aria-label={
                        unreadMailCount > 0
                          ? `Outlook Mail, ${unreadMailCount} unread messages`
                          : 'Outlook Mail'
                      }
                      className="relative w-[36px] h-[36px] rounded-full border border-white/25 bg-[#1D1E44]/75 backdrop-blur-sm text-[#F5E2AC] flex items-center justify-center shrink-0 shadow-md hover:bg-[#31214F] transition-colors cursor-pointer"
                    >
                      <Bell className="w-[17px] h-[17px]" strokeWidth={2.1} />
                      {unreadMailCount > 0 && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#38BDF8] ring-2 ring-[#1D1E44]"
                        />
                      )}
                    </button>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowMenuPopover((prev) => !prev)}
                        aria-label="TA account menu"
                        className="w-[38px] h-[38px] rounded-full border border-white/30 bg-[#31214F] text-[#F5E2AC] font-serif font-bold text-[14px] flex items-center justify-center shrink-0 shadow-md cursor-pointer"
                      >
                        TA
                      </button>

                    {showMenuPopover && (
                      <div className="absolute right-0 mt-2 w-44 rounded-xl bg-[#1D1E44] border border-white/20 shadow-xl py-1.5 z-50">
                        <div className="px-3 py-1.5 border-b border-white/10 text-[11px] text-white/75">
                          TA • {subject.courseCode} • ID {taId}
                        </div>
                        <button
                          type="button"
                          onClick={() => navigateTo('more')}
                          className="w-full text-left px-3 py-2 text-[12.5px] font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          Theme &amp; Settings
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

              {/* Hero Headline: Welcome TA */}
              <div className="relative z-20 flex flex-col justify-center flex-1 pl-4 pr-6 pb-2.5 max-w-[260px]">
                <h1
                  className="font-serif font-extrabold text-[clamp(23px,3.4dvh,29px)] leading-[1.06] tracking-[-0.01em] drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)]"
                  style={{ color: isDark ? '#F5E2AC' : '#F3E3C3' }}
                >
                  Welcome TA
                </h1>
                <p className="mt-1 text-[11.5px] font-sans font-semibold text-white/95 drop-shadow-[0_1px_5px_rgba(0,0,0,0.55)]">
                  {subject.courseTitle} • {subject.courseCode}
                </p>
                <p className="mt-0.5 text-[10px] font-sans text-white/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]">
                  {subject.sections.length} Active Sections • {subject.students.length} Students
                </p>
              </div>
            </header>

            {/* Fixed Single-Screen TA Body */}
            <main className="flex-1 min-h-0 px-4 pt-1.5 pb-[82px] flex flex-col justify-between gap-1.5">
              {/* 1. Active Section & Quick QR Card */}
              <section
                aria-label="Active section"
                className="rounded-[15px] px-3.5 py-2 shrink-0"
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
                    <Calendar className="w-[13px] h-[13px]" strokeWidth={2.1} />
                    <span className="text-[10px] font-sans font-extrabold tracking-[0.04em] uppercase">
                      NEXT SECTION · {activeSection.day}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigateTo('sections')}
                    className="text-[10.5px] font-sans font-semibold text-[var(--text-primary)] hover:opacity-75 cursor-pointer"
                  >
                    Sections &amp; Files →
                  </button>
                </div>

                <div className="mt-1 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-[14px] font-sans font-extrabold text-[var(--text-primary)] leading-tight truncate">
                      {activeSection.name} ({activeSection.group})
                    </h2>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] font-sans font-medium text-[var(--text-secondary)]">
                      <Clock className="w-[11px] h-[11px] shrink-0" />
                      <span className="tabular-nums truncate">{activeSection.time}</span>
                      <span>•</span>
                      <MapPin className="w-[11px] h-[11px] shrink-0" />
                      <span className="truncate">{activeSection.location}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openSectionQr(activeSection.id)}
                    className="w-[52px] h-[50px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 shrink-0 active:scale-95 transition-transform cursor-pointer"
                    style={{
                      background: isDark
                        ? 'linear-gradient(145deg, #3D306D 0%, #272052 100%)'
                        : '#FAF4E8',
                      border: isDark
                        ? '1px solid rgba(245, 226, 172, 0.42)'
                        : '1px solid var(--border-color)',
                      color: isDark ? '#F5E2AC' : '#1D1E44',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <QrCode className="w-[19px] h-[19px]" strokeWidth={2} />
                    <span className="text-[9px] font-sans font-extrabold leading-none">QR</span>
                  </button>
                </div>
              </section>

              {/* 2. 2x2 Quick Actions */}
              <section aria-label="TA tools" className="grid grid-cols-2 gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateTo('sections')}
                  className="h-[clamp(56px,7.6dvh,70px)] rounded-[14px] flex flex-col items-center justify-center gap-1 active:scale-[0.98] transition-transform cursor-pointer"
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
                  <FileUp className="w-[19px] h-[19px]" style={{ color: isDark ? '#DDD6FE' : 'currentColor' }} />
                  <span className="text-[11.5px] font-sans font-bold leading-none">
                    Sections &amp; Files
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('attendance')}
                  className="h-[clamp(56px,7.6dvh,70px)] rounded-[14px] flex flex-col items-center justify-center gap-1 active:scale-[0.98] transition-transform cursor-pointer"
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
                  <UserCheck className="w-[19px] h-[19px]" style={{ color: isDark ? '#DDD6FE' : 'currentColor' }} />
                  <span className="text-[11.5px] font-sans font-bold leading-none">
                    Manual Attendance
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('submissions')}
                  className="h-[clamp(56px,7.6dvh,70px)] rounded-[14px] flex flex-col items-center justify-center gap-1 active:scale-[0.98] transition-transform cursor-pointer relative"
                  style={{
                    background: isDark
                      ? 'linear-gradient(155deg, rgba(68, 44, 102, 0.90) 0%, rgba(44, 28, 74, 0.95) 100%)'
                      : '#E4D1B0',
                    border: isDark ? '1.5px solid rgba(245, 226, 172, 0.32)' : 'none',
                    color: isDark ? '#F7F8FF' : '#2E2448',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <FileCheck2 className="w-[19px] h-[19px]" style={{ color: isDark ? '#F5E2AC' : 'currentColor' }} />
                  <span className="text-[11.5px] font-sans font-bold leading-none">
                    Submitted Tasks ({pendingSubmissionsCount})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('grades')}
                  className="h-[clamp(56px,7.6dvh,70px)] rounded-[14px] flex flex-col items-center justify-center gap-1 active:scale-[0.98] transition-transform cursor-pointer"
                  style={{
                    background: isDark
                      ? 'linear-gradient(155deg, rgba(68, 44, 102, 0.90) 0%, rgba(44, 28, 74, 0.95) 100%)'
                      : '#E4D1B0',
                    border: isDark ? '1.5px solid rgba(245, 226, 172, 0.32)' : 'none',
                    color: isDark ? '#F7F8FF' : '#2E2448',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <ClipboardCheck className="w-[19px] h-[19px]" style={{ color: isDark ? '#F5E2AC' : 'currentColor' }} />
                  <span className="text-[11.5px] font-sans font-bold leading-none">
                    Record Grades
                  </span>
                </button>
              </section>

              {/* 3. Outlook Mail & Send Message Card */}
              <button
                type="button"
                onClick={() => {
                  setShowMailComposer(true);
                  setMailSentNotice(null);
                  navigateTo('outlook');
                }}
                className="w-full text-left rounded-[14px] px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0 active:scale-[0.99] transition-transform cursor-pointer"
                style={{
                  background: isDark
                    ? 'linear-gradient(135deg, rgba(26, 48, 96, 0.92) 0%, rgba(30, 32, 82, 0.96) 100%)'
                    : 'var(--bg-card-accent)',
                  border: isDark
                    ? '1px solid rgba(147, 197, 253, 0.28)'
                    : '1px solid var(--border-accent-card)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: isDark ? 'rgba(56, 189, 248, 0.16)' : '#E5EFFC',
                      color: isDark ? '#93C5FD' : '#0F6CBD',
                    }}
                  >
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[12.5px] font-sans font-extrabold text-[var(--text-primary)] truncate">
                        Outlook Mail
                      </p>
                      {unreadMailCount > 0 && (
                        <span
                          className="px-1.5 py-0.5 rounded-full text-[9.5px] font-sans font-bold leading-none"
                          style={{
                            backgroundColor: 'var(--pill-active-bg)',
                            color: 'var(--pill-active-text)',
                          }}
                        >
                          {unreadMailCount} new
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <span
                  className="px-2.5 py-1 rounded-[9px] text-[10.5px] font-sans font-bold inline-flex items-center gap-1 shrink-0"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  <Send className="w-3 h-3" />
                  <span>Send</span>
                </span>
              </button>

              {/* 4. My Sections Strip */}
              <section aria-label="Course sections" className="shrink-0 space-y-1">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif font-extrabold text-[14px] text-[var(--text-primary)] leading-tight">
                    My Sections
                  </h2>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {subject.sections.map((sec, idx) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => openSectionQr(sec.id)}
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
                      <p className="text-[10.5px] font-sans font-extrabold text-[var(--text-primary)] truncate">
                        {sec.name}
                      </p>
                      <p className="text-[9.5px] font-sans font-semibold text-[var(--text-accent)] truncate">
                        {sec.day}
                      </p>
                      <p className="text-[9px] font-sans text-[var(--text-secondary)] truncate">
                        {sec.location.split('–')[1]?.trim() || sec.location}
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            </main>
          </motion.div>
        )}

        {/* 2. SECTIONS VIEW (EACH SECTION HAS READY FILE + UPLOAD FOR MYSELF + UPLOAD ASSIGNMENT FOR STUDENTS) */}
        {activeView === 'sections' && (
          <motion.div
            key="ta-sections"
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
              <div>
                <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
                  Sections &amp; Files
                </h1>
                <p className="text-[11px] font-sans font-semibold text-[var(--text-accent-muted)]">
                  {subject.courseCode} • Ready Files, Personal Notes &amp; Student Assignments
                </p>
              </div>
            </div>

            <div className="px-5 space-y-4">
              {subject.sections.map((sec, idx) => {
                const secAtt = attendanceBySection[sec.id] ?? {};
                const secPresent = subject.students.filter((st) => secAtt[st.id]).length;
                const secPrivateFiles = uploadedFiles.filter(
                  (f) => f.audience === 'private' && f.targetSection === sec.name
                );
                const secStudentFiles = uploadedFiles.filter(
                  (f) =>
                    f.audience === 'student' &&
                    (f.targetSection === sec.name || f.targetSection === 'All Sections')
                );

                return (
                  <div
                    key={sec.id}
                    className="rounded-[18px] p-4 space-y-3"
                    style={{
                      backgroundColor: idx % 2 === 1 ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                      border:
                        idx % 2 === 1
                          ? '1px solid var(--border-accent-card)'
                          : '1px solid var(--border-color)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    {/* Section Header & Schedule */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className="inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-sans font-bold"
                          style={{
                            backgroundColor: 'var(--bg-subcard)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-accent)',
                          }}
                        >
                          {sec.day} • {sec.group}
                        </span>
                        <h2 className="mt-1.5 text-[15.5px] font-sans font-bold text-[var(--text-primary)]">
                          {sec.name}
                        </h2>
                      </div>
                      <span
                        className="px-2.5 py-1 rounded-full text-[10.5px] font-sans font-semibold tabular-nums shrink-0"
                        style={{
                          backgroundColor: 'var(--status-bg)',
                          border: '1px solid var(--status-border)',
                          color: 'var(--status-text)',
                        }}
                      >
                        {secPresent}/{subject.students.length} Present
                      </span>
                    </div>

                    <div className="space-y-1 text-[11.5px] font-sans text-[var(--text-secondary)]">
                      <p className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                        <span className="tabular-nums">{sec.time}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                        <span>{sec.location}</span>
                      </p>
                    </div>

                    {/* A) Ready Section File (Always Available) */}
                    <div
                      className="rounded-[13px] p-3 space-y-2"
                      style={{
                        backgroundColor: 'var(--bg-subcard)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-sans font-extrabold uppercase tracking-wide text-[var(--text-accent)]">
                          Section File Ready
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-full text-[9.5px] font-sans font-bold"
                          style={{
                            backgroundColor: 'var(--status-bg)',
                            color: 'var(--status-text)',
                          }}
                        >
                          Ready PDF
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[12px] font-sans font-bold text-[var(--text-primary)] truncate">
                              {sec.readyFile.title}
                            </p>
                            <p className="text-[10px] font-sans text-[var(--text-secondary)] truncate">
                              {sec.readyFile.fileName} • {sec.readyFile.fileSize}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setPreviewFile({
                              title: sec.readyFile.title,
                              fileName: sec.readyFile.fileName,
                              fileSize: sec.readyFile.fileSize,
                              subtitle: `${subject.courseCode} • ${sec.name} (${sec.group})`,
                              bodyText: sec.readyFile.topics,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-[9px] text-[11px] font-sans font-bold shrink-0 cursor-pointer"
                          style={{
                            backgroundColor: 'var(--btn-primary-bg)',
                            color: 'var(--btn-primary-text)',
                          }}
                        >
                          Open
                        </button>
                      </div>
                    </div>

                    {/* B) Upload for Yourself (Private TA File) */}
                    <div
                      className="rounded-[13px] p-3 space-y-2"
                      style={{
                        backgroundColor: 'var(--bg-subcard)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-[10.5px] font-sans font-bold text-[var(--text-primary)]">
                          <Lock className="w-3.5 h-3.5 text-[var(--text-accent)]" />
                          <span>My Private Files (TA Only)</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => openUploadModal(sec.name, 'private')}
                          className="px-2.5 py-1 rounded-full text-[10.5px] font-sans font-bold inline-flex items-center gap-1 cursor-pointer"
                          style={{
                            backgroundColor: 'var(--btn-secondary-bg)',
                            color: 'var(--btn-secondary-text)',
                          }}
                        >
                          <Plus className="w-3 h-3" />
                          <span>Upload for Myself</span>
                        </button>
                      </div>

                      {secPrivateFiles.length === 0 ? (
                        <p className="text-[10.5px] font-sans text-[var(--text-secondary)]">
                          No personal TA notes uploaded for {sec.name} yet.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {secPrivateFiles.map((f) => (
                            <div
                              key={f.id}
                              className="rounded-[9px] px-2.5 py-1.5 flex items-center justify-between gap-2"
                              style={{ backgroundColor: 'var(--bg-card)' }}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewFile({
                                    title: f.title,
                                    fileName: f.fileName,
                                    fileSize: f.fileSize,
                                    subtitle: `Private TA File • ${sec.name}`,
                                    bodyText: `Personal teaching assistant notes uploaded for ${sec.name} (${subject.courseCode}). Visible only to you.`,
                                  })
                                }
                                className="min-w-0 text-left flex-1 cursor-pointer"
                              >
                                <p className="text-[11.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                                  {f.title}
                                </p>
                                <p className="text-[10px] font-sans text-[var(--text-secondary)] truncate">
                                  {f.fileName} • {f.fileSize} • {f.uploadedAt}
                                </p>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteFile(f.id)}
                                aria-label={`Delete ${f.title}`}
                                className="p-1 text-[var(--text-secondary)] hover:text-[var(--status-danger-text)] cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* C) Upload Assignment / Quiz / File for Students */}
                    <div
                      className="rounded-[13px] p-3 space-y-2"
                      style={{
                        backgroundColor: 'var(--bg-subcard)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-[10.5px] font-sans font-bold text-[var(--text-primary)]">
                          <Send className="w-3.5 h-3.5 text-[var(--text-accent)]" />
                          <span>Student Files &amp; Assignments</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => openUploadModal(sec.name, 'student')}
                          className="px-2.5 py-1 rounded-full text-[10.5px] font-sans font-bold inline-flex items-center gap-1 cursor-pointer"
                          style={{
                            backgroundColor: 'var(--btn-primary-bg)',
                            color: 'var(--btn-primary-text)',
                          }}
                        >
                          <Plus className="w-3 h-3" />
                          <span>Give Assignment</span>
                        </button>
                      </div>

                      {secStudentFiles.length === 0 ? (
                        <p className="text-[10.5px] font-sans text-[var(--text-secondary)]">
                          No assignments or quizzes posted to {sec.name} yet.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {secStudentFiles.map((f) => (
                            <div
                              key={f.id}
                              className="rounded-[9px] px-2.5 py-1.5 flex items-center justify-between gap-2"
                              style={{ backgroundColor: 'var(--bg-card)' }}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewFile({
                                    title: f.title,
                                    fileName: f.fileName,
                                    fileSize: f.fileSize,
                                    subtitle: `${f.category} for ${f.targetSection}${
                                      f.dueDate ? ` • Due ${f.dueDate}` : ''
                                    }`,
                                    bodyText: `Published to students in ${f.targetSection} (${subject.courseCode}). Students can download this file and submit solutions for grading.`,
                                  })
                                }
                                className="min-w-0 text-left flex-1 cursor-pointer"
                              >
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className="px-1.5 py-0.5 rounded text-[9px] font-bold"
                                    style={{
                                      backgroundColor: 'var(--bg-subcard)',
                                      color: 'var(--text-accent)',
                                    }}
                                  >
                                    {f.category}
                                  </span>
                                  <p className="text-[11.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                                    {f.title}
                                  </p>
                                </div>
                                <p className="text-[10px] font-sans text-[var(--text-secondary)] truncate">
                                  {f.fileName} • {f.fileSize}
                                  {f.dueDate ? ` • Due ${f.dueDate}` : ''}
                                </p>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteFile(f.id)}
                                aria-label={`Delete ${f.title}`}
                                className="p-1 text-[var(--text-secondary)] hover:text-[var(--status-danger-text)] cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Section QR & Attendance Quick Row */}
                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => openSectionQr(sec.id)}
                        className="h-[38px] rounded-[11px] text-[12px] font-sans font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--btn-primary-bg)',
                          color: 'var(--btn-primary-text)',
                        }}
                      >
                        <QrCode className="w-4 h-4" />
                        <span>Section QR</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveSectionId(sec.id);
                          navigateTo('attendance');
                        }}
                        className="h-[38px] rounded-[11px] text-[12px] font-sans font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--btn-secondary-bg)',
                          color: 'var(--btn-secondary-text)',
                        }}
                      >
                        <UserCheck className="w-4 h-4" />
                        <span>Attendance</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* 3. UNIQUE SECTION QR CODE VIEW */}
        {activeView === 'qr' && (
          <motion.div
            key="ta-qr"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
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
              <div>
                <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
                  Section Attendance QR
                </h1>
                <p className="text-[11px] font-sans font-semibold text-[var(--text-accent-muted)]">
                  Unique QR code per section
                </p>
              </div>
            </div>

            <div className="px-5 pb-4 flex items-center gap-2 overflow-x-auto no-scrollbar">
              {subject.sections.map((sec) => {
                const isSelected = sec.id === activeSection.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSectionId(sec.id)}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-full text-[12px] font-sans font-semibold whitespace-nowrap shrink-0 cursor-pointer"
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
                    {sec.name}
                  </button>
                );
              })}
            </div>

            <div className="px-5 space-y-4">
              <div
                className="rounded-[22px] p-5 text-center space-y-4"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div>
                  <span
                    className="px-3 py-1 rounded-full text-[11px] font-sans font-bold"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-accent)',
                    }}
                  >
                    {subject.courseCode} • {activeSection.group}
                  </span>
                  <h2 className="mt-2 text-[17px] font-sans font-extrabold text-[var(--text-primary)]">
                    {activeSection.name}
                  </h2>
                  <p className="mt-0.5 text-[11.5px] font-sans text-[var(--text-secondary)]">
                    {activeSection.day} · {activeSection.time}
                  </p>
                  <p className="text-[11.5px] font-sans text-[var(--text-secondary)]">
                    {activeSection.location}
                  </p>
                </div>

                <SectionQrSvg seed={getSectionQrValue(activeSection)} />

                <div
                  className="rounded-[12px] px-3 py-2 text-[11px] font-mono font-semibold text-[var(--text-accent)] break-all"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  {getSectionQrValue(activeSection)}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setSectionTokenBump((prev) => ({
                        ...prev,
                        [activeSection.id]: (prev[activeSection.id] ?? 0) + 1,
                      }))
                    }
                    className="h-[42px] rounded-[11px] text-[12px] font-sans font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--btn-secondary-bg)',
                      color: 'var(--btn-secondary-text)',
                    }}
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>New QR Token</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('attendance')}
                    className="h-[42px] rounded-[11px] text-[12px] font-sans font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--btn-primary-bg)',
                      color: 'var(--btn-primary-text)',
                    }}
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Manual List</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* 4. MANUAL ATTENDANCE (10 STUDENTS) */}
        {activeView === 'attendance' && (
          <motion.div
            key="ta-attendance"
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
              <div>
                <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
                  Manual Attendance
                </h1>
                <p className="text-[11px] font-sans font-semibold text-[var(--text-accent-muted)]">
                  {subject.courseCode} • {activeSection.name} ({activeSection.location})
                </p>
              </div>
            </div>

            <div className="px-5 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
              {subject.sections.map((sec) => {
                const isSelected = sec.id === activeSection.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSectionId(sec.id)}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-full text-[12px] font-sans font-semibold whitespace-nowrap shrink-0 cursor-pointer"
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
                    {sec.name}
                  </button>
                );
              })}
            </div>

            <div className="px-5 space-y-3">
              <div
                className="rounded-[16px] p-3.5 flex items-center justify-between gap-2"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[var(--text-accent)]" />
                  <span className="text-[13px] font-sans font-bold text-[var(--text-primary)] tabular-nums">
                    Present: {presentCount} / {subject.students.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={markAllPresent}
                  className="px-3 py-1.5 rounded-full text-[11px] font-sans font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  Mark All Present
                </button>
              </div>

              <div className="space-y-2">
                {subject.students.map((student, idx) => {
                  const isPresent = !!currentAttendance[student.id];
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
                        className="h-[32px] px-3 rounded-full text-[11px] font-sans font-bold inline-flex items-center gap-1.5 shrink-0 transition-all cursor-pointer"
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
          </motion.div>
        )}

        {/* 5. SUBMITTED ASSIGNMENTS REVIEW & GRADING VIEW */}
        {activeView === 'submissions' && (
          <motion.div
            key="ta-submissions"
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
              <div>
                <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
                  Submitted Assignments
                </h1>
                <p className="text-[11px] font-sans font-semibold text-[var(--text-accent-muted)]">
                  Review solutions &amp; assign grades ({subject.courseCode})
                </p>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="px-5 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
              {(['All', 'Pending', 'Graded'] as const).map((tab) => {
                const count =
                  tab === 'All'
                    ? submissions.length
                    : submissions.filter((s) => s.status === tab).length;
                const active = submissionFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setSubmissionFilter(tab)}
                    className="min-h-[34px] px-3.5 py-1.5 rounded-full text-[12px] font-sans font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    style={
                      active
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
                    {tab} ({count})
                  </button>
                );
              })}
            </div>

            <div className="px-5 space-y-3">
              {filteredSubmissions.map((sub, idx) => {
                const isGraded = sub.status === 'Graded';
                return (
                  <div
                    key={sub.id}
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
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold"
                            style={{
                              backgroundColor: 'var(--bg-subcard)',
                              color: 'var(--text-accent)',
                            }}
                          >
                            {sub.sectionName}
                          </span>
                          <span className="text-[10.5px] font-sans text-[var(--text-secondary)]">
                            {sub.submittedAt}
                          </span>
                        </div>
                        <h2 className="mt-1 text-[14.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                          {sub.studentName}
                        </h2>
                        <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate">
                          {sub.assignmentTitle}
                        </p>
                      </div>

                      <span
                        className="px-2.5 py-0.5 rounded-full text-[10.5px] font-sans font-bold shrink-0"
                        style={
                          isGraded
                            ? {
                                backgroundColor: 'var(--status-bg)',
                                border: '1px solid var(--status-border)',
                                color: 'var(--status-text)',
                              }
                            : {
                                backgroundColor: 'var(--status-pending-bg)',
                                color: 'var(--status-pending-text)',
                              }
                        }
                      >
                        {isGraded ? `Graded · ${sub.score}/15` : 'Pending'}
                      </span>
                    </div>

                    {/* Submitted File Row + Preview Button */}
                    <div
                      className="rounded-[12px] px-3 py-2 flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: 'var(--bg-subcard)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-sans font-semibold text-[var(--text-primary)] truncate">
                            {sub.fileName}
                          </p>
                          <p className="text-[10px] font-sans text-[var(--text-secondary)]">
                            {sub.fileSize}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveSubmissionPreview(sub)}
                        className="px-2.5 py-1.5 rounded-[9px] text-[11px] font-sans font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--btn-secondary-bg)',
                          color: 'var(--btn-secondary-text)',
                        }}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Check File</span>
                      </button>
                    </div>

                    {/* Inline Grade Score + Save */}
                    <div className="flex items-center gap-2 pt-0.5">
                      <label
                        className="w-[96px] h-[38px] rounded-[10px] px-2.5 flex items-center justify-between gap-1 shrink-0 cursor-text"
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <span className="text-[10px] font-sans font-semibold text-[var(--text-secondary)]">
                          Score
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={15}
                          step={0.5}
                          value={sub.score}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) =>
                            handleUpdateSubmission(
                              sub.id,
                              sub.studentId,
                              e.target.value === '' ? 0 : Number(e.target.value) || 0,
                              sub.feedback,
                              false
                            )
                          }
                          aria-label={`Assignment score for ${sub.studentName}`}
                          className="w-10 text-right bg-transparent text-[13px] font-sans font-bold text-[var(--text-primary)] tabular-nums focus:outline-none"
                        />
                        <span className="text-[10px] text-[var(--text-secondary)]">/15</span>
                      </label>

                      <input
                        type="text"
                        value={sub.feedback}
                        onChange={(e) =>
                          handleUpdateSubmission(
                            sub.id,
                            sub.studentId,
                            sub.score,
                            e.target.value,
                            false
                          )
                        }
                        placeholder="Add short note..."
                        aria-label={`Feedback for ${sub.studentName}`}
                        className="flex-1 min-w-0 h-[38px] rounded-[10px] px-2.5 text-[12px] font-sans focus:outline-none"
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)',
                        }}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateSubmission(
                            sub.id,
                            sub.studentId,
                            sub.score,
                            sub.feedback,
                            true
                          )
                        }
                        className="h-[38px] px-3 rounded-[10px] text-[11.5px] font-sans font-bold shrink-0 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--btn-primary-bg)',
                          color: 'var(--btn-primary-text)',
                        }}
                      >
                        {isGraded ? 'Update' : 'Grade'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* 6. RECORD GRADES LIST (LARGER DETAILED CARDS -> CLICK OPENS FULL STUDENT PAGE) */}
        {activeView === 'grades' && (
          <motion.div
            key="ta-grades"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="min-h-screen min-h-dvh w-full pb-28"
          >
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
                    Recorded Grades
                  </h1>
                  <p className="text-[11px] font-sans font-semibold text-[var(--text-accent-muted)]">
                    {subject.courseCode}
                  </p>
                </div>
              </div>

              {gradesSavedNote && (
                <span
                  className="px-2.5 py-1 rounded-full text-[10.5px] font-sans font-semibold shrink-0"
                  style={{
                    backgroundColor: 'var(--status-bg)',
                    border: '1px solid var(--status-border)',
                    color: 'var(--status-text)',
                  }}
                >
                  {gradesSavedNote}
                </span>
              )}
            </div>

            <div className="px-5 space-y-3">
              {subject.students.map((student, idx) => {
                const g = grades[student.id];
                const total = computeTaStudentTotal(g);
                const letter = scoreToLetter(total);
                return (
                  <button
                    key={student.id}
                    type="button"
                    onClick={() => openStudentGradeDetail(student.id)}
                    className="w-full text-left rounded-[20px] p-4 space-y-3 active:scale-[0.99] transition-transform cursor-pointer"
                    style={{
                      backgroundColor: idx % 2 === 1 ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                      border:
                        idx % 2 === 1
                          ? '1px solid var(--border-accent-card)'
                          : '1px solid var(--border-color)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-8 h-8 rounded-full text-[12px] font-sans font-bold flex items-center justify-center shrink-0 tabular-nums"
                          style={{
                            backgroundColor: 'var(--bg-subcard)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-accent)',
                          }}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <h2 className="text-[15.5px] font-sans font-extrabold text-[var(--text-primary)] truncate">
                            {student.name}
                          </h2>
                          <p className="text-[11px] font-sans text-[var(--text-secondary)]">
                            {subject.courseCode} • {subject.shortTitle}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <span
                            className="inline-block px-3 py-1 rounded-full text-[12px] font-sans font-extrabold tabular-nums"
                            style={{
                              backgroundColor: 'var(--pill-active-bg)',
                              color: 'var(--pill-active-text)',
                            }}
                          >
                            {total}/100 · {letter}
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[var(--text-secondary)]" />
                      </div>
                    </div>

                    {/* Expanded Preview Breakdown Grid */}
                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        { label: 'Quizzes', val: `${g.quiz1 + g.quiz2}/20` },
                        { label: 'Attend', val: `${g.attendance}/10` },
                        { label: 'Midterm', val: `${g.midterm}/20` },
                        { label: 'CW/HW/Lab', val: `${g.cw + g.hw + g.assignment + g.practical}/50` },
                      ].map((box) => (
                        <div
                          key={box.label}
                          className="rounded-[10px] px-2 py-1.5 text-center"
                          style={{
                            backgroundColor: 'var(--bg-subcard)',
                            border: '1px solid var(--border-color)',
                          }}
                        >
                          <p className="text-[9.5px] font-sans font-semibold text-[var(--text-secondary)] truncate">
                            {box.label}
                          </p>
                          <p className="mt-0.5 text-[11.5px] font-sans font-bold text-[var(--text-primary)] tabular-nums">
                            {box.val}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div
                      className="pt-2 flex items-center justify-end text-[11px] font-sans"
                      style={{ borderTop: '1px solid var(--border-color)' }}
                    >
                      <span className="font-bold text-[var(--text-accent)] shrink-0">
                        Edit Full Sheet →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* 7. FULL DETAILED GRADE PAGE PER STUDENT */}
        {activeView === 'student-grade-detail' && (
          <motion.div
            key={`ta-student-${selectedStudent.id}`}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.2 }}
            className="min-h-screen min-h-dvh w-full pb-28"
          >
            <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => navigateTo('grades')}
                  aria-label="Back to All Students Grades"
                  className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight truncate">
                    {selectedStudent.name}
                  </h1>
                  <p className="text-[11px] font-sans font-semibold text-[var(--text-accent-muted)]">
                    Student #{selectedStudentIndex + 1} • {subject.courseCode} ({subject.courseTitle})
                  </p>
                </div>
              </div>
            </div>

            <div className="px-5 space-y-4">
              {/* Student Grade Summary Hero */}
              <div
                className="rounded-[22px] p-4 space-y-3"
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
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10.5px] font-sans font-bold uppercase tracking-[0.06em] text-[var(--text-accent-muted)]">
                      Course Total Grade
                    </p>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="font-serif font-extrabold text-[34px] leading-none text-[var(--text-primary)] tabular-nums">
                        {selectedStudentTotal}
                      </span>
                      <span className="text-[13px] font-sans font-semibold text-[var(--text-secondary)]">
                        / 100
                      </span>
                    </div>
                  </div>

                  <div className="text-right space-y-1">
                    <span
                      className="inline-block px-3.5 py-1 rounded-full text-[13px] font-sans font-extrabold"
                      style={{
                        backgroundColor: 'var(--pill-active-bg)',
                        color: 'var(--pill-active-text)',
                      }}
                    >
                      Grade: {selectedStudentLetter}
                    </span>
                    <p className="text-[10.5px] font-sans text-[var(--status-text)] font-semibold">
                      Auto-calculated live
                    </p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div
                  className="h-2 rounded-full overflow-hidden"
                  style={{ backgroundColor: 'var(--bg-subcard)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, selectedStudentTotal)}%`,
                      backgroundColor: 'var(--btn-primary-bg)',
                    }}
                  />
                </div>
              </div>

              {/* All 8 Assessment Components Editable Grid */}
              <div
                className="rounded-[20px] p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <h2 className="text-[12px] font-sans font-bold uppercase tracking-[0.06em] text-[var(--text-accent-muted)]">
                  Detailed Assessment Breakdown
                </h2>

                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { key: 'quiz1', label: 'Quiz 1', max: 10 },
                      { key: 'quiz2', label: 'Quiz 2', max: 10 },
                      { key: 'attendance', label: 'Attendance', max: 10 },
                      { key: 'midterm', label: 'Midterm Exam', max: 20 },
                      { key: 'cw', label: 'Classwork (CW)', max: 10 },
                      { key: 'hw', label: 'Homework (HW)', max: 10 },
                      { key: 'assignment', label: 'Assignments', max: 15 },
                      { key: 'practical', label: 'Lab / Practical', max: 15 },
                    ] as const
                  ).map((item) => (
                    <label
                      key={item.key}
                      className="rounded-[12px] p-3 flex flex-col gap-1 cursor-text"
                      style={{
                        backgroundColor: 'var(--bg-subcard)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <span className="flex items-center justify-between text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                        <span>{item.label}</span>
                        <span className="tabular-nums opacity-80">/{item.max}</span>
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={item.max}
                        step={0.5}
                        value={selectedStudentGrade[item.key]}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) =>
                          handleGradeNumberInput(
                            selectedStudent.id,
                            item.key,
                            item.max,
                            e.target.value
                          )
                        }
                        aria-label={`${selectedStudent.name} ${item.label}`}
                        className="w-full bg-transparent text-[18px] font-sans font-extrabold text-[var(--text-primary)] tabular-nums focus:outline-none"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* TA Feedback Remarks */}
              <div
                className="rounded-[18px] p-4 space-y-2"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <label
                  htmlFor="ta-student-feedback"
                  className="block text-[12px] font-sans font-bold text-[var(--text-accent)]"
                >
                  TA Evaluation &amp; Notes
                </label>
                <textarea
                  id="ta-student-feedback"
                  rows={3}
                  value={selectedStudentGrade.feedback}
                  onChange={(e) =>
                    handleGradeFeedbackInput(selectedStudent.id, e.target.value)
                  }
                  placeholder="Write feedback on student performance..."
                  className="w-full rounded-[12px] p-3 text-[12.5px] font-sans focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary-bg)]"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              {/* Previous / Next Student Controls */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={selectedStudentIndex <= 0}
                  onClick={() =>
                    openStudentGradeDetail(subject.students[selectedStudentIndex - 1].id)
                  }
                  className="h-[44px] rounded-[12px] text-[12.5px] font-sans font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--btn-secondary-bg)',
                    color: 'var(--btn-secondary-text)',
                  }}
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Prev Student</span>
                </button>

                <button
                  type="button"
                  disabled={selectedStudentIndex >= subject.students.length - 1}
                  onClick={() =>
                    openStudentGradeDetail(subject.students[selectedStudentIndex + 1].id)
                  }
                  className="h-[44px] rounded-[12px] text-[12.5px] font-sans font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  <span>Next Student</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* 7B. TA OUTLOOK MAIL (INBOX + COMPOSE & SEND MESSAGE) */}
        {activeView === 'outlook' && (
          <motion.div
            key="ta-outlook"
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
                    {taEmail}
                  </p>
                </div>
              </div>

              {unreadMailCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllMailRead}
                  className="min-h-[34px] px-2.5 rounded-xl text-[11px] font-sans font-semibold cursor-pointer shrink-0 hover:opacity-80"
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
                aria-label="Compose Outlook message"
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
                        Send Outlook Message
                      </h2>
                      <p className="text-[10.5px] font-sans text-[var(--text-secondary)] truncate">
                        Microsoft Outlook • {subject.courseCode}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowMailComposer((v) => !v)}
                    className="px-2.5 py-1 rounded-full text-[11px] font-sans font-bold cursor-pointer shrink-0"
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
                    {/* Quick Recipient Presets */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      {[
                        `All ${subject.courseCode} Students`,
                        `${activeSection.name}`,
                        `Course Coordinator`,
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
                            className="px-2.5 py-1 rounded-full text-[10.5px] font-sans font-semibold whitespace-nowrap shrink-0 cursor-pointer"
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

                    {/* Pick Specific Student or Edit To Field */}
                    <div className="grid grid-cols-1 gap-2">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label
                            htmlFor="ta-mail-to"
                            className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]"
                          >
                            To (Email / Recipient)
                          </label>
                          <select
                            aria-label="Quick pick student recipient"
                            value=""
                            onChange={(e) => {
                              const picked = subject.students.find(
                                (st) => st.id === e.target.value
                              );
                              if (picked) {
                                setMailTo(`${picked.name} <${picked.id}@uec.edu>`);
                                setMailError(null);
                              }
                            }}
                            className="text-[10.5px] font-sans font-semibold bg-transparent text-[var(--text-accent)] focus:outline-none cursor-pointer"
                          >
                            <option value="">+ Pick student</option>
                            {subject.students.map((st) => (
                              <option key={st.id} value={st.id} className="text-black">
                                {st.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <input
                          id="ta-mail-to"
                          type="text"
                          value={mailTo}
                          onChange={(e) => {
                            setMailTo(e.target.value);
                            setMailError(null);
                          }}
                          placeholder="student@uec.edu or Section group..."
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
                          htmlFor="ta-mail-subject"
                          className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1"
                        >
                          Subject
                        </label>
                        <input
                          id="ta-mail-subject"
                          type="text"
                          value={mailSubject}
                          onChange={(e) => {
                            setMailSubject(e.target.value);
                            setMailError(null);
                          }}
                          placeholder={`e.g., ${subject.shortTitle} Quiz & Lab Notes`}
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
                          htmlFor="ta-mail-body"
                          className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1"
                        >
                          Message
                        </label>
                        <textarea
                          id="ta-mail-body"
                          rows={3}
                          value={mailBody}
                          onChange={(e) => {
                            setMailBody(e.target.value);
                            setMailError(null);
                          }}
                          placeholder="Write your Outlook message here..."
                          className="w-full p-3 rounded-[10px] text-[12.5px] font-sans focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary-bg)]"
                          style={{
                            backgroundColor: 'var(--bg-input)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                          }}
                        />
                      </div>
                    </div>

                    {mailError && (
                      <p className="text-[11.5px] font-sans font-semibold text-[var(--status-danger-text)]">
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
                      <span>Send Outlook Message</span>
                    </button>
                  </form>
                )}
              </section>

              {/* Filter Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {(['All', 'Inbox', 'Unread', 'Sent'] as const).map((tab) => {
                  const active = mailFilter === tab;
                  const label =
                    tab === 'Unread'
                      ? `Unread (${unreadMailCount})`
                      : tab === 'Sent'
                        ? `Sent (${sentMailCount})`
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
                              <div className="flex items-center gap-1.5 min-w-0">
                                {msg.unread && (
                                  <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: isDark ? '#47F0CE' : '#332052' }}
                                    aria-label="Unread"
                                  />
                                )}
                                <span className="text-[12px] font-sans font-bold text-[var(--text-primary)] truncate">
                                  {isSent ? `To: ${msg.recipient}` : msg.sender}
                                </span>
                              </div>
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
                              <span
                                className="px-2 py-0.5 rounded-[6px] text-[10px] font-semibold shrink-0"
                                style={{
                                  backgroundColor: isSent
                                    ? 'var(--status-bg)'
                                    : 'var(--bg-subcard)',
                                  color: isSent ? 'var(--status-text)' : 'var(--text-accent)',
                                }}
                              >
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

        {/* 8. TA MORE / THEME & ACCOUNT */}
        {activeView === 'more' && (
          <motion.div
            key="ta-more"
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
                TA Hub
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
                  TA
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[15px] font-sans font-bold text-[var(--text-primary)]">
                    Welcome TA — {subject.shortTitle}
                  </h2>
                  <p className="text-[11.5px] font-sans text-[var(--text-accent-muted)] tabular-nums">
                    TA ID: {taId} • {subject.courseCode} ({subject.courseTitle})
                  </p>
                  <p className="text-[11px] font-sans text-[var(--text-secondary)]">
                    {subject.department}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => navigateTo('submissions')}
                  className="rounded-[14px] p-3 text-left flex items-center gap-2.5 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <FileCheck2 className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                  <span className="text-[12.5px] font-sans font-bold text-[var(--text-primary)]">
                    Submissions ({pendingSubmissionsCount})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('outlook')}
                  className="rounded-[14px] p-3 text-left flex items-center gap-2.5 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-card-accent)',
                    border: '1px solid var(--border-accent-card)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <Mail className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                  <span className="text-[12.5px] font-sans font-bold text-[var(--text-primary)]">
                    Outlook ({unreadMailCount})
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => navigateTo('attendance')}
                className="w-full rounded-[14px] p-3 text-left flex items-center justify-between gap-2.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <span className="flex items-center gap-2.5">
                  <BookOpen className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                  <span className="text-[12.5px] font-sans font-bold text-[var(--text-primary)]">
                    Manual Attendance List
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--text-secondary)]" />
              </button>

              {/* Appearance Switcher */}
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
                    <p className="text-[10.5px] font-sans font-bold uppercase tracking-[0.06em] text-[var(--text-accent-muted)]">
                      Appearance
                    </p>
                    <h3 className="text-[13.5px] font-sans font-bold text-[var(--text-primary)]">
                      App Theme Mode
                    </h3>
                  </div>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[10.5px] font-sans font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-accent)',
                    }}
                  >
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
                    className="h-[40px] rounded-[11px] px-3 flex items-center justify-center gap-2 text-[12px] font-sans font-bold transition-all cursor-pointer"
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
                    className="h-[40px] rounded-[11px] px-3 flex items-center justify-center gap-2 text-[12px] font-sans font-bold transition-all cursor-pointer"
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

      {/* MODAL: SECTION UPLOAD (FOR MYSELF vs ASSIGNMENT FOR STUDENTS) */}
      <AnimatePresence>
        {uploadTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setUploadTarget(null)}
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
                  <span className="text-[10.5px] font-sans font-bold uppercase tracking-wider text-[var(--text-accent)]">
                    {uploadTarget.sectionName} •{' '}
                    {uploadTarget.audience === 'private'
                      ? 'Private TA Storage'
                      : 'Publish to Students'}
                  </span>
                  <h3 className="font-serif font-bold text-[18px] text-[var(--text-primary)]">
                    {uploadTarget.audience === 'private'
                      ? 'Upload File for Yourself'
                      : 'Send Assignment / File to Students'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadTarget(null)}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {uploadTarget.audience === 'student' && (
                <div className="flex flex-wrap gap-1.5">
                  {STUDENT_FILE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFileCategory(cat)}
                      className="px-3 py-1 rounded-full text-[11px] font-sans font-semibold cursor-pointer"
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
              )}

              <div>
                <label className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={fileTitle}
                  onChange={(e) => {
                    setFileTitle(e.target.value);
                    setUploadError(null);
                  }}
                  placeholder={
                    uploadTarget.audience === 'private'
                      ? 'e.g., Solution Key & Board Notes'
                      : 'e.g., Assignment 4 — Problem Set'
                  }
                  className="w-full h-[42px] px-3 rounded-[10px] text-[13px] font-sans focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              {uploadTarget.audience === 'student' && fileCategory === 'Assignment' && (
                <div>
                  <label className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1">
                    Submission Deadline
                  </label>
                  <input
                    type="text"
                    value={fileDueDate}
                    onChange={(e) => setFileDueDate(e.target.value)}
                    placeholder="e.g., Nov 25 · 23:59"
                    className="w-full h-[40px] px-3 rounded-[10px] text-[12.5px] font-sans focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              )}

              <div>
                <input
                  ref={fileInputRef}
                  id="section-modal-file-input"
                  type="file"
                  onChange={handleFileChange}
                  className="sr-only"
                />
                <label
                  htmlFor="section-modal-file-input"
                  className="w-full min-h-[76px] rounded-[12px] border border-dashed flex flex-col items-center justify-center gap-1 px-4 py-3 text-center cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    borderColor: 'var(--pill-inactive-border)',
                  }}
                >
                  {uploadTarget.audience === 'private' ? (
                    <FolderLock className="w-5 h-5 text-[var(--text-accent)]" />
                  ) : (
                    <Upload className="w-5 h-5 text-[var(--text-accent)]" />
                  )}
                  <span className="text-[12px] font-sans font-semibold text-[var(--text-primary)] truncate max-w-full">
                    {pickedFile
                      ? `${pickedFile.name} (${pickedFile.size})`
                      : 'Tap to attach PDF / DOC / Image file'}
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
                {uploadTarget.audience === 'private'
                  ? 'Save Private File'
                  : 'Send Assignment to Students'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: READY / UPLOADED FILE PREVIEW */}
      <AnimatePresence>
        {previewFile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewFile(null)}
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
                  <span className="text-[10.5px] font-sans font-bold uppercase tracking-wider text-[var(--text-accent)]">
                    {previewFile.subtitle}
                  </span>
                  <h3 className="mt-0.5 font-serif font-bold text-[18px] text-[var(--text-primary)]">
                    {previewFile.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewFile(null)}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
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
                  {previewFile.fileName} ({previewFile.fileSize})
                </p>
                <p className="text-[12.5px] font-sans text-[var(--text-secondary)] leading-relaxed">
                  {previewFile.bodyText}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPreviewFile(null)}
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

      {/* MODAL: SUBMITTED ASSIGNMENT SOLUTION PREVIEW & QUICK GRADE */}
      <AnimatePresence>
        {activeSubmissionPreview && (() => {
          const liveSub =
            submissions.find((s) => s.id === activeSubmissionPreview.id) ??
            activeSubmissionPreview;
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveSubmissionPreview(null)}
              className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end justify-center"
            >
              <motion.div
                initial={{ y: 36, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 36, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[430px] rounded-t-[26px] p-5 pb-8 space-y-3.5"
                style={{
                  backgroundColor: 'var(--bg-card-solid)',
                  borderTop: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10.5px] font-sans font-bold uppercase tracking-wider text-[var(--text-accent)]">
                      {liveSub.sectionName} • {liveSub.submittedAt}
                    </span>
                    <h3 className="font-serif font-bold text-[18px] text-[var(--text-primary)]">
                      {liveSub.studentName}
                    </h3>
                    <p className="text-[11.5px] font-sans text-[var(--text-secondary)]">
                      {liveSub.fileName} ({liveSub.fileSize})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSubmissionPreview(null)}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div
                  className="rounded-[14px] p-3.5 space-y-1.5"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <p className="text-[10.5px] font-sans font-bold uppercase text-[var(--text-accent-muted)]">
                    Submitted Solution Preview
                  </p>
                  <p className="text-[12.5px] font-mono text-[var(--text-primary)] leading-relaxed">
                    {liveSub.previewText}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label
                    className="rounded-[10px] px-3 py-2 flex flex-col gap-0.5"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                      Grade /15
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      step={0.5}
                      value={liveSub.score}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) =>
                        handleUpdateSubmission(
                          liveSub.id,
                          liveSub.studentId,
                          e.target.value === '' ? 0 : Number(e.target.value) || 0,
                          liveSub.feedback,
                          false
                        )
                      }
                      className="w-full bg-transparent text-[16px] font-bold text-[var(--text-primary)] tabular-nums focus:outline-none"
                    />
                  </label>

                  <label
                    className="col-span-2 rounded-[10px] px-3 py-2 flex flex-col gap-0.5"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                      TA Comment
                    </span>
                    <input
                      type="text"
                      value={liveSub.feedback}
                      onChange={(e) =>
                        handleUpdateSubmission(
                          liveSub.id,
                          liveSub.studentId,
                          liveSub.score,
                          e.target.value,
                          false
                        )
                      }
                      placeholder="Write grading feedback..."
                      className="w-full bg-transparent text-[12.5px] text-[var(--text-primary)] focus:outline-none"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleUpdateSubmission(
                      liveSub.id,
                      liveSub.studentId,
                      liveSub.score,
                      liveSub.feedback,
                      true
                    );
                    setActiveSubmissionPreview(null);
                  }}
                  className="w-full h-[44px] rounded-[12px] text-[13px] font-sans font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  Save Grade &amp; Mark Checked ({liveSub.score}/15)
                </button>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Fixed Bottom Navigation Dock for TA */}
      <nav
        aria-label="TA bottom navigation"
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

          {/* Sections */}
          <button
            type="button"
            onClick={() => navigateTo('sections')}
            aria-current={isNavActive('sections') ? 'page' : undefined}
            className="flex flex-col items-center justify-center cursor-pointer focus:outline-none"
          >
            {isNavActive('sections') ? (
              <div
                className="rounded-[18px] px-3.5 py-1.5 flex flex-col items-center justify-center shadow-sm"
                style={{
                  backgroundColor: 'var(--nav-active-bg)',
                  color: 'var(--nav-active-text)',
                }}
              >
                <Calendar className="w-[19px] h-[19px]" strokeWidth={2.2} />
                <span className="mt-0.5 text-[9.5px] font-sans font-semibold leading-none">
                  Sections
                </span>
              </div>
            ) : (
              <div
                className="min-h-[48px] flex flex-col items-center justify-center gap-1 hover:opacity-75 transition-opacity"
                style={{ color: 'var(--nav-inactive-text)' }}
              >
                <Calendar className="w-[20px] h-[20px]" strokeWidth={1.95} />
                <span className="text-[9.5px] font-sans font-semibold leading-none">Sections</span>
              </div>
            )}
          </button>

          {/* Center Section QR Button */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => navigateTo('qr')}
              aria-label="Section Attendance QR"
              aria-current={isNavActive('qr') ? 'page' : undefined}
              className="w-[62px] h-[62px] -mt-6 rounded-full border-[4px] shadow-[0_4px_12px_rgba(29,30,68,0.22)] flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all cursor-pointer focus:outline-none"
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
              <QrCode className="w-[22px] h-[22px]" strokeWidth={2} />
              <span className="text-[9px] font-sans font-bold leading-none tracking-wide">
                QR Code
              </span>
            </button>
          </div>

          {/* Grades */}
          <button
            type="button"
            onClick={() => navigateTo('grades')}
            aria-current={isNavActive('grades') ? 'page' : undefined}
            className="flex flex-col items-center justify-center cursor-pointer focus:outline-none"
          >
            {isNavActive('grades') ? (
              <div
                className="rounded-[18px] px-3.5 py-1.5 flex flex-col items-center justify-center shadow-sm"
                style={{
                  backgroundColor: 'var(--nav-active-bg)',
                  color: 'var(--nav-active-text)',
                }}
              >
                <ClipboardCheck className="w-[19px] h-[19px]" strokeWidth={2.2} />
                <span className="mt-0.5 text-[9.5px] font-sans font-semibold leading-none">
                  Grades
                </span>
              </div>
            ) : (
              <div
                className="min-h-[48px] flex flex-col items-center justify-center gap-1 hover:opacity-75 transition-opacity"
                style={{ color: 'var(--nav-inactive-text)' }}
              >
                <ClipboardCheck className="w-[20px] h-[20px]" strokeWidth={1.95} />
                <span className="text-[9.5px] font-sans font-semibold leading-none">Grades</span>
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
