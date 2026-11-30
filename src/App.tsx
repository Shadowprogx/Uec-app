import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { preloadAllAppImages } from './utils/preloadImages';
import { SplashScreen } from './components/SplashScreen';
import { LoginScreen } from './components/LoginScreen';
import { HomeScreen } from './components/HomeScreen';

const TAHomeScreen = lazy(() =>
  import('./components/TAHomeScreen').then((m) => ({ default: m.TAHomeScreen }))
);
const DoctorHomeScreen = lazy(() =>
  import('./components/DoctorHomeScreen').then((m) => ({ default: m.DoctorHomeScreen }))
);
const CafeteriaStaffScreen = lazy(() =>
  import('./components/CafeteriaStaffScreen').then((m) => ({
    default: m.CafeteriaStaffScreen,
  }))
);
import {
  AssignmentItem,
  CAFETERIA_MENU,
  INITIAL_ASSIGNMENTS,
  INITIAL_OUTLOOK_MESSAGES,
  MenuItem,
  OutlookMessage,
} from './data/campusData';
import {
  CafeteriaOrder,
  CafeteriaOrderStatus,
  INITIAL_CAFETERIA_ORDERS,
  isCafeteriaStaffLogin,
} from './data/cafeteriaStaffData';
import { isTaId, TaStudentGrade } from './data/taData';
import { resolveDoctorId } from './data/doctorData';
import {
  computeTotalScore,
  GpaCourseRow,
  INITIAL_GPA_COURSES,
  scoreToLetterGrade,
} from './components/GpaCalculatorView';
import { ThemeProvider } from './context/ThemeContext';

type Screen = 'splash' | 'login' | 'home';

export default function App() {
  const [screen, setScreen] = useState<Screen>('splash');

  useEffect(() => {
    preloadAllAppImages();
  }, []);
  const [studentId, setStudentId] = useState('477');
  const [role, setRole] = useState('Student');
  const [cafeteriaMenu, setCafeteriaMenu] = useState<MenuItem[]>(CAFETERIA_MENU);
  const [cafeteriaOrders, setCafeteriaOrders] = useState<CafeteriaOrder[]>(
    INITIAL_CAFETERIA_ORDERS
  );
  const [studentOutlookMessages, setStudentOutlookMessages] = useState<OutlookMessage[]>(
    INITIAL_OUTLOOK_MESSAGES
  );
  const [studentGpaCourses, setStudentGpaCourses] = useState<GpaCourseRow[]>(
    INITIAL_GPA_COURSES
  );
  const [studentAssignments, setStudentAssignments] = useState<AssignmentItem[]>(
    INITIAL_ASSIGNMENTS
  );

  const handleSubmitStudentAssignment = useCallback(
    (id: string, fileInfo: { fileName: string; fileSize: string }) => {
      setStudentAssignments((prev) =>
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
    },
    []
  );

  const handleSyncStudentGradeFromTa = useCallback(
    (courseCode: string, taGrade: TaStudentGrade) => {
      setStudentGpaCourses((prev) =>
        prev.map((course) => {
          if (course.code !== courseCode) return course;
          const nextScores = {
            ...course.scores,
            quiz: Math.min(10, Math.round((taGrade.quiz1 + taGrade.quiz2) / 2)),
            attendance: Math.min(10, taGrade.attendance),
            midterm: Math.min(20, taGrade.midterm),
            cw: Math.min(10, taGrade.cw),
            hw: Math.min(10, Math.round((taGrade.assignment / 15) * 10)),
          };
          const total = computeTotalScore(nextScores);
          return {
            ...course,
            scores: nextScores,
            grade: scoreToLetterGrade(total),
            feedback: taGrade.feedback || course.feedback,
          };
        })
      );
      // Deliver assignment grade right inside the student's Submitted assignment card
      setStudentAssignments((prev) =>
        prev.map((item) =>
          item.courseCode === courseCode && item.status === 'Submitted'
            ? {
                ...item,
                score: `${taGrade.assignment} / 15`,
                feedback: taGrade.feedback || item.feedback,
              }
            : item
        )
      );
    },
    []
  );

  const handleSendStudentOutlookMessage = useCallback((msg: OutlookMessage) => {
    setStudentOutlookMessages((prev) => [msg, ...prev]);
  }, []);

  const handleMarkStudentMailRead = useCallback((id: string) => {
    setStudentOutlookMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, unread: false } : m))
    );
  }, []);

  const handleMarkAllStudentMailRead = useCallback(() => {
    setStudentOutlookMessages((prev) => prev.map((m) => ({ ...m, unread: false })));
  }, []);

  const handleUpdateOrderStatus = useCallback(
    (orderId: string, status: CafeteriaOrderStatus) => {
      setCafeteriaOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
    },
    []
  );

  const handleAddMenuItem = useCallback((item: MenuItem) => {
    setCafeteriaMenu((prev) => [item, ...prev]);
  }, []);

  const handleToggleItemAvailability = useCallback((itemId: string) => {
    setCafeteriaMenu((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, available: item.available === false } : item
      )
    );
  }, []);

  const handleDeleteMenuItem = useCallback((itemId: string) => {
    setCafeteriaMenu((prev) => prev.filter((item) => item.id !== itemId));
  }, []);

  const handlePlaceCafeteriaOrder = useCallback((order: CafeteriaOrder) => {
    setCafeteriaOrders((prev) => [order, ...prev]);
  }, []);

  const handleSplashComplete = useCallback(() => {
    setScreen((current) => (current === 'splash' ? 'login' : current));
  }, []);

  const handleLogin = useCallback(
    (payload?: { universityId?: string; role?: string }) => {
      if (payload?.universityId) setStudentId(payload.universityId);
      if (payload?.role) setRole(payload.role);
      setScreen('home');
    },
    []
  );

  const handleSignOut = useCallback(() => {
    setScreen('login');
  }, []);

  return (
    <ThemeProvider>
      <div className="min-h-screen min-h-dvh w-full bg-[#0B0F1E] flex justify-center">
        <div className="w-full max-w-[430px] min-h-screen min-h-dvh relative shadow-[0_0_50px_rgba(0,0,0,0.55)] overflow-x-hidden">
          {screen === 'splash' && <SplashScreen onComplete={handleSplashComplete} />}
          {screen === 'login' && (
            <div className="uec-page-soft w-full min-h-screen min-h-dvh">
              <LoginScreen onLogin={handleLogin} />
            </div>
          )}
          {screen === 'home' && (
            <div className="uec-page-soft w-full min-h-screen min-h-dvh">
              <Suspense
                fallback={
                  <div
                    className="min-h-screen min-h-dvh w-full flex items-center justify-center"
                    style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                  >
                    <div className="w-7 h-7 rounded-full border-2 border-[var(--text-accent)] border-t-transparent animate-spin" />
                  </div>
                }
              >
                {(() => {
                  if (isCafeteriaStaffLogin(studentId, role)) {
                    return (
                      <CafeteriaStaffScreen
                        menuItems={cafeteriaMenu}
                        orders={cafeteriaOrders}
                        onUpdateOrderStatus={handleUpdateOrderStatus}
                        onAddMenuItem={handleAddMenuItem}
                        onToggleItemAvailability={handleToggleItemAvailability}
                        onDeleteMenuItem={handleDeleteMenuItem}
                        onSignOut={handleSignOut}
                      />
                    );
                  }
                  const doctorId = resolveDoctorId(studentId, role);
                  if (doctorId) {
                    return (
                      <DoctorHomeScreen
                        doctorId={doctorId}
                        onSendStudentOutlookMessage={handleSendStudentOutlookMessage}
                        onSignOut={handleSignOut}
                      />
                    );
                  }
                  if (isTaId(studentId)) {
                    return (
                      <TAHomeScreen
                        taId={studentId}
                        onSyncStudentGrade={handleSyncStudentGradeFromTa}
                        onSignOut={handleSignOut}
                      />
                    );
                  }
                  return (
                    <HomeScreen
                      studentId={studentId}
                      role={role}
                      cafeteriaMenu={cafeteriaMenu}
                      onPlaceCafeteriaOrder={handlePlaceCafeteriaOrder}
                      outlookMessages={studentOutlookMessages}
                      onMarkMailRead={handleMarkStudentMailRead}
                      onMarkAllMailRead={handleMarkAllStudentMailRead}
                      gpaCourses={studentGpaCourses}
                      assignments={studentAssignments}
                      onSubmitAssignment={handleSubmitStudentAssignment}
                      onSignOut={handleSignOut}
                    />
                  );
                })()}
              </Suspense>
            </div>
          )}
        </div>
      </div>
    </ThemeProvider>
  );
}
