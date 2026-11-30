import { Dispatch, SetStateAction, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import jsQR from 'jsqr';
import {
  ArrowLeft,
  Award,
  Bell,
  Box,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  IdCard,
  Layers,
  Lock,
  LogOut,
  MapPin,
  Maximize2,
  Moon,
  Pause,
  Play,
  QrCode,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  SwitchCamera,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CAMPUS_BUILDINGS,
  CAMPUS_EVENTS,
  CAMPUS_MAP_IMAGES,
  CampusBuilding,
  CampusEvent,
  CampusMapLayer,
  PADEL_COURTS,
  PADEL_SLOTS,
  PadelReservation,
  PadelTimeSlot,
  ScheduleSession,
} from '../data/campusData';
import { useTheme } from '../context/ThemeContext';

/* ---------------- PADEL BOOKING VIEW ---------------- */
interface PadelBookingViewProps {
  studentId: string;
  reservations: Record<string, PadelReservation>;
  activeBookingKey: string | null;
  onChangeReservations: Dispatch<SetStateAction<Record<string, PadelReservation>>>;
  onChangeActiveBookingKey: Dispatch<SetStateAction<string | null>>;
  onBack: () => void;
}

const SESSION_DURATION_SECONDS = 15 * 60; // 15-minute sessions

function getCurrentQuarterClockSeconds(): number {
  const now = new Date();
  const elapsedInQuarter = (now.getMinutes() % 15) * 60 + now.getSeconds();
  const remaining = SESSION_DURATION_SECONDS - elapsedInQuarter;
  return remaining > 0 ? remaining : SESSION_DURATION_SECONDS;
}

function getEffectiveRemaining(res: PadelReservation, nowMs: number): number {
  if (res.status === 'Completed') return 0;
  if (res.status === 'Active' && res.timerEndsAt) {
    return Math.max(0, Math.ceil((res.timerEndsAt - nowMs) / 1000));
  }
  return res.remainingSeconds;
}

function formatTimerMMSS(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PadelBookingView({
  studentId,
  reservations,
  activeBookingKey,
  onChangeReservations,
  onChangeActiveBookingKey,
  onBack,
}: PadelBookingViewProps) {
  const { isDark } = useTheme();
  const [slotTab, setSlotTab] = useState<'available' | 'booked'>('available');
  const [periodFilter, setPeriodFilter] = useState<'All' | 'Morning' | 'Afternoon' | 'Late'>('All');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [liveNotice, setLiveNotice] = useState<string | null>(null);

  // Full-screen booking / detail page state
  const [selectedSlot, setSelectedSlot] = useState<PadelTimeSlot | null>(null);
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [playerCount, setPlayerCount] = useState<2 | 3 | 4>(4);
  const [playerIds, setPlayerIds] = useState<string[]>([studentId, '', '', '']);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<number, string>>({});

  const courtObj = PADEL_COURTS[0];
  const minIdLength = studentId && studentId.length < 6 ? Math.max(3, studentId.length) : 6;

  // Live 500ms tick driving both the court clock and active timestamp-based session countdown
  useEffect(() => {
    const interval = setInterval(() => {
      const currentNow = Date.now();
      setNowMs(currentNow);

      if (activeBookingKey) {
        onChangeReservations((prev) => {
          const target = prev[activeBookingKey];
          if (!target || target.status !== 'Active' || !target.timerEndsAt) {
            return prev;
          }
          const left = Math.max(0, Math.ceil((target.timerEndsAt - currentNow) / 1000));
          if (left === 0) {
            return {
              ...prev,
              [activeBookingKey]: {
                ...target,
                status: 'Completed',
                remainingSeconds: 0,
                timerEndsAt: undefined,
              },
            };
          }
          return prev;
        });
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [activeBookingKey, onChangeReservations]);

  const showNotice = (msg: string) => {
    setLiveNotice(msg);
    setTimeout(() => {
      setLiveNotice((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const activeReservation = activeBookingKey ? reservations[activeBookingKey] : undefined;

  // Split live into Available (empty slots) and Booked (taken by people)
  const availableSlotsAll = PADEL_SLOTS.filter((slot) => !reservations[slot.id]);
  const bookedSessionsAll = PADEL_SLOTS.map((slot) => reservations[slot.id]).filter(
    (res): res is PadelReservation => Boolean(res)
  );

  const filteredAvailableSlots =
    periodFilter === 'All'
      ? availableSlotsAll
      : availableSlotsAll.filter((slot) => slot.period === periodFilter);

  const remainingSeconds = activeReservation
    ? getEffectiveRemaining(activeReservation, nowMs)
    : getCurrentQuarterClockSeconds();

  // Circular SVG geometry
  const radius = 74;
  const circumference = 2 * Math.PI * radius;
  const progress = remainingSeconds / SESSION_DURATION_SECONDS;
  const strokeDashoffset = circumference * (1 - progress);

  const ringStrokeColor =
    activeReservation?.status === 'Completed'
      ? 'var(--status-border)'
      : activeReservation && remainingSeconds > 0 && remainingSeconds <= 120
        ? '#D97706'
        : 'var(--timer-ring)';

  const openSlotPage = (slot: PadelTimeSlot) => {
    const existing = reservations[slot.id];
    setSelectedSlot(slot);
    setFormError(null);
    setFieldErrors({});
    if (existing && !existing.isOtherGroup) {
      setIsEditingExisting(false);
      setPlayerCount(existing.playerCount);
      setPlayerIds([...existing.playerIds, '', '', '', ''].slice(0, 4));
    } else {
      setIsEditingExisting(false);
      setPlayerCount(4);
      setPlayerIds([studentId || '', '', '', '']);
    }
  };

  const handlePlayerCountChange = (count: 2 | 3 | 4) => {
    setPlayerCount(count);
    setFormError(null);
    setFieldErrors({});
  };

  const handlePlayerIdChange = (index: number, rawValue: string) => {
    const digitsOnly = rawValue.replace(/\D/g, '').slice(0, 10);
    setPlayerIds((prev) => {
      const next = prev.map((val, i) => (i === index ? digitsOnly : val));
      const nextErrors: Record<number, string> = {};
      const seen = new Map<string, number>();
      next.slice(0, playerCount).forEach((val, idx) => {
        if (!val) return;
        if (seen.has(val)) {
          nextErrors[idx] = 'Duplicate ID — each player must have a unique ID';
          nextErrors[seen.get(val)!] = 'Duplicate ID — each player must have a unique ID';
        } else {
          seen.set(val, idx);
        }
      });
      setFieldErrors(nextErrors);
      return next;
    });
    setFormError(null);
  };

  const validateAndBuildIds = (): string[] | null => {
    const activeIds = playerIds.slice(0, playerCount).map((id) => id.trim());
    const errors: Record<number, string> = {};

    activeIds.forEach((id, idx) => {
      if (!id) {
        errors[idx] = `Enter Player ${idx + 1} University ID`;
      } else if (id.length < minIdLength) {
        errors[idx] = `ID must be at least ${minIdLength} digits`;
      }
    });

    const seen = new Map<string, number>();
    activeIds.forEach((id, idx) => {
      if (!id) return;
      if (seen.has(id)) {
        errors[idx] = 'Duplicate ID — each player must have a unique ID';
        errors[seen.get(id)!] = 'Duplicate ID — each player must have a unique ID';
      } else {
        seen.set(id, idx);
      }
    });

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError(`Please enter ${playerCount} valid unique University IDs.`);
      return null;
    }

    return activeIds;
  };

  const handleSaveBooking = (startTimerImmediately: boolean) => {
    if (!selectedSlot) return;
    const validIds = validateAndBuildIds();
    if (!validIds) return;

    const key = selectedSlot.id;
    const prevExisting = reservations[key];
    const now = Date.now();

    onChangeReservations((prev) => {
      const updated = { ...prev };

      if (startTimerImmediately) {
        Object.keys(updated).forEach((k) => {
          const item = updated[k];
          if (k !== key && item.status === 'Active') {
            updated[k] = {
              ...item,
              status: 'Paused',
              remainingSeconds: getEffectiveRemaining(item, now),
              timerEndsAt: undefined,
            };
          }
        });
      }

      const initialRemaining =
        prevExisting && isEditingExisting
          ? getEffectiveRemaining(prevExisting, now) || SESSION_DURATION_SECONDS
          : SESSION_DURATION_SECONDS;

      updated[key] = {
        key,
        courtName: courtObj.name,
        slot: selectedSlot,
        playerCount,
        playerIds: validIds,
        status: startTimerImmediately
          ? 'Active'
          : isEditingExisting && prevExisting
            ? prevExisting.status
            : 'Booked',
        remainingSeconds: initialRemaining,
        timerEndsAt: startTimerImmediately ? now + initialRemaining * 1000 : undefined,
      };
      return updated;
    });

    if (startTimerImmediately) {
      onChangeActiveBookingKey(key);
    }

    showNotice(
      isEditingExisting
        ? `${selectedSlot.startLabel} player list updated`
        : `${selectedSlot.startLabel} booked (${playerCount} players)`
    );
    setIsEditingExisting(false);
    setSelectedSlot(null);
  };

  const handleStartOrResumeSession = (key: string) => {
    const now = Date.now();
    onChangeReservations((prev) => {
      const target = prev[key];
      if (!target || target.isOtherGroup) return prev;

      const updated = { ...prev };
      Object.keys(updated).forEach((k) => {
        if (k !== key && updated[k].status === 'Active') {
          updated[k] = {
            ...updated[k],
            status: 'Paused',
            remainingSeconds: getEffectiveRemaining(updated[k], now),
            timerEndsAt: undefined,
          };
        }
      });

      const baseSeconds =
        target.status === 'Completed' || target.remainingSeconds <= 0
          ? SESSION_DURATION_SECONDS
          : target.remainingSeconds;

      updated[key] = {
        ...target,
        status: 'Active',
        remainingSeconds: baseSeconds,
        timerEndsAt: now + baseSeconds * 1000,
      };
      return updated;
    });
    onChangeActiveBookingKey(key);
  };

  const handlePauseSession = (key: string) => {
    const now = Date.now();
    onChangeReservations((prev) => {
      const target = prev[key];
      if (!target || target.status !== 'Active') return prev;
      return {
        ...prev,
        [key]: {
          ...target,
          status: 'Paused',
          remainingSeconds: getEffectiveRemaining(target, now),
          timerEndsAt: undefined,
        },
      };
    });
  };

  const handleResetSessionTimer = (key: string) => {
    onChangeReservations((prev) => {
      const target = prev[key];
      if (!target) return prev;
      return {
        ...prev,
        [key]: {
          ...target,
          status: 'Booked',
          remainingSeconds: SESSION_DURATION_SECONDS,
          timerEndsAt: undefined,
        },
      };
    });
  };

  const handleCancelBooking = (key: string) => {
    const cancelledSlot = reservations[key]?.slot;
    onChangeReservations((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (activeBookingKey === key) {
      onChangeActiveBookingKey(null);
    }
    if (cancelledSlot) {
      showNotice(`${cancelledSlot.startLabel} is now back in Available Slots`);
    }
    setIsEditingExisting(false);
    setSelectedSlot(null);
  };

  const selectedBooking = selectedSlot ? reservations[selectedSlot.id] : undefined;
  const studentIdAlreadyUsed = playerIds.slice(0, playerCount).includes(studentId);
  const validEnteredCount = playerIds
    .slice(0, playerCount)
    .filter((id, idx) => id.trim().length >= minIdLength && !fieldErrors[idx]).length;

  return selectedSlot ? (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
          {/* Full-Page Header */}
          <div className="px-5 pt-5 pb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsEditingExisting(false);
                  setSelectedSlot(null);
                }}
                aria-label="Back to Padel Slots"
                className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="font-serif font-bold text-[19.5px] text-[var(--text-primary)] leading-tight">
                  {selectedBooking?.isOtherGroup
                    ? 'Booked by Players'
                    : selectedBooking && !isEditingExisting
                      ? 'Session Details'
                      : isEditingExisting
                        ? 'Edit Players'
                        : 'Register Players'}
                </h1>
                <p className="text-[11px] font-sans text-[var(--text-accent-muted)]">
                  {courtObj.name}
                </p>
              </div>
            </div>
          </div>

          <div className="px-5 space-y-5">
            {/* Selected Session Summary Banner */}
            <div
              className="rounded-[20px] p-4 flex items-center justify-between gap-3"
              style={{
                backgroundColor: isDark ? '#3A3E4A' : '#E2E4E9',
                border: isDark
                  ? '1px solid rgba(255, 255, 255, 0.16)'
                  : '1px solid #C6CAD3',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div>
                <div className="inline-flex items-center gap-1.5 text-[10.5px] font-sans font-semibold text-[var(--text-accent)]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>15-Minute Campus Session</span>
                </div>
                <h2 className="mt-1 font-serif font-bold text-[19px] text-[var(--text-primary)] tabular-nums">
                  {selectedSlot.startLabel} – {selectedSlot.endLabel}
                </h2>
              </div>
              <div
                className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-accent)',
                }}
              >
                <Clock className="w-5 h-5" />
              </div>
            </div>

            {selectedBooking?.isOtherGroup ? (
              /* Booked by another group */
              <div className="space-y-4">
                <div
                  className="rounded-[20px] p-4 space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[var(--text-accent)] font-sans font-bold text-[13.5px]">
                      <Lock className="w-4 h-4" />
                      <span>Booked ({selectedBooking.playerCount} Players)</span>
                    </div>
                    <span className="text-[11px] font-sans text-[var(--text-secondary)]">
                      Occupied
                    </span>
                  </div>

                  <div className="space-y-2">
                    {selectedBooking.playerIds.map((pid, idx) => (
                      <div
                        key={`${pid}-${idx}`}
                        className="rounded-[12px] px-4 py-2.5 flex items-center justify-between"
                        style={{
                          backgroundColor: 'var(--bg-subcard)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <span className="text-[12px] font-sans text-[var(--text-secondary)]">
                          Player {idx + 1}
                        </span>
                        <span className="text-[13px] font-sans font-bold text-[var(--text-accent)] tabular-nums">
                          ID: {pid}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedSlot(null)}
                  className="w-full h-[46px] rounded-[12px] font-sans font-bold text-[13.5px] cursor-pointer"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  Back to Slots
                </button>
              </div>
            ) : selectedBooking && !isEditingExisting ? (
              /* User's Booked Session Full-Page Summary */
              <div className="space-y-4">
                <div
                  className="rounded-[20px] p-4 space-y-3"
                  style={{
                    backgroundColor: 'var(--status-bg)',
                    border: '1px solid var(--status-border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="flex items-center gap-2 font-sans font-bold text-[13.5px]"
                      style={{ color: 'var(--status-text)' }}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {selectedBooking.status} ({selectedBooking.playerCount} Players)
                      </span>
                    </div>
                    <span className="text-[12px] font-sans font-bold text-[var(--text-accent)] tabular-nums">
                      {formatTimerMMSS(getEffectiveRemaining(selectedBooking, nowMs))}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {selectedBooking.playerIds.map((pid, idx) => (
                      <div
                        key={`${pid}-${idx}`}
                        className="rounded-[14px] px-4 py-3 flex items-center justify-between"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <span className="text-[12px] font-sans font-medium text-[var(--text-secondary)]">
                          Player {idx + 1}
                          {pid === studentId ? ' (You)' : ''}
                        </span>
                        <span className="text-[13px] font-sans font-bold text-[var(--text-accent)] tabular-nums">
                          ID: {pid}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Timer + Edit + Cancel actions */}
                <div className="space-y-2.5">
                  {selectedBooking.status === 'Active' ? (
                    <button
                      type="button"
                      onClick={() => {
                        handlePauseSession(selectedBooking.key);
                        setSelectedSlot(null);
                      }}
                      className="w-full h-[46px] rounded-[12px] font-sans font-bold text-[13.5px] flex items-center justify-center gap-2 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }}
                    >
                      <Pause className="w-4 h-4" />
                      <span>Pause Session Timer</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        handleStartOrResumeSession(selectedBooking.key);
                        setSelectedSlot(null);
                      }}
                      className="w-full h-[46px] rounded-[12px] font-sans font-bold text-[13.5px] flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }}
                    >
                      <Play className="w-4 h-4" />
                      <span>
                        {selectedBooking.status === 'Paused'
                          ? 'Resume Timer'
                          : selectedBooking.status === 'Completed'
                            ? 'Restart 15:00 Timer'
                            : 'Start 15:00 Timer'}
                      </span>
                    </button>
                  )}

                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPlayerCount(selectedBooking.playerCount);
                        setPlayerIds(
                          [...selectedBooking.playerIds, '', '', '', ''].slice(0, 4)
                        );
                        setIsEditingExisting(true);
                      }}
                      className="flex-1 h-[44px] rounded-[12px] font-sans font-semibold text-[12.5px] flex items-center justify-center gap-2 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--pill-inactive-bg)',
                        border: '1px solid var(--pill-inactive-border)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Edit3 className="w-4 h-4 text-[var(--text-accent)]" />
                      <span>Edit Players</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCancelBooking(selectedBooking.key)}
                      className="h-[44px] px-4 rounded-[12px] font-sans font-semibold text-[12.5px] flex items-center justify-center gap-1.5 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--status-danger-bg)',
                        border: '1px solid var(--status-danger-border)',
                        color: 'var(--status-danger-text)',
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Cancel</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Step 1: Player Count (2, 3, 4) + Step 2: Required University IDs */
              <div className="space-y-5">
                {/* Select 2, 3, or 4 Players */}
                <div className="space-y-2.5">
                  <label className="block text-[11px] font-sans font-semibold tracking-[0.06em] uppercase text-[var(--text-accent-muted)]">
                    How many players? (2, 3, or 4)
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {([2, 3, 4] as const).map((count) => {
                      const selected = playerCount === count;
                      const label =
                        count === 2 ? 'Singles' : count === 3 ? '3-Player' : 'Doubles';
                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() => handlePlayerCountChange(count)}
                          className="rounded-[16px] py-3 px-2 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
                          style={
                            selected
                              ? {
                                  backgroundColor: 'var(--pill-active-bg)',
                                  color: 'var(--pill-active-text)',
                                  boxShadow: 'var(--shadow-card)',
                                }
                              : {
                                  backgroundColor: 'var(--bg-card)',
                                  border: '1px solid var(--border-color)',
                                  color: 'var(--text-primary)',
                                }
                          }
                        >
                          <div className="flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5" />
                            <span className="font-serif font-bold text-[18px] tabular-nums">
                              {count}
                            </span>
                          </div>
                          <span className="text-[10.5px] font-sans font-semibold opacity-80">
                            {label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Required University ID for each player */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-sans font-semibold tracking-[0.06em] uppercase text-[var(--text-accent-muted)]">
                      Required University IDs
                    </label>
                    <span className="text-[11px] font-sans font-semibold text-[var(--text-accent)] tabular-nums">
                      {validEnteredCount} / {playerCount} Ready
                    </span>
                  </div>

                  <div className="space-y-3">
                    {Array.from({ length: playerCount }, (_, idx) => {
                      const val = (playerIds[idx] ?? '').trim();
                      const error = fieldErrors[idx];
                      const isRowValid = val.length >= minIdLength && !error;
                      const canFillMyId = Boolean(studentId && !val && !studentIdAlreadyUsed);

                      return (
                        <div key={idx} className="space-y-1">
                          <div
                            className="h-[48px] rounded-[14px] px-4 flex items-center gap-3 border transition-colors"
                            style={{
                              backgroundColor: 'var(--bg-input)',
                              borderColor: error
                                ? 'var(--status-danger-border)'
                                : isRowValid
                                  ? 'var(--status-border)'
                                  : 'var(--border-color)',
                            }}
                          >
                            <IdCard className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                            <span className="text-[11.5px] font-sans font-semibold text-[var(--text-secondary)] shrink-0">
                              P{idx + 1}
                            </span>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={playerIds[idx] ?? ''}
                              onChange={(e) => handlePlayerIdChange(idx, e.target.value)}
                              placeholder={`Player ${idx + 1} ID (min ${minIdLength} digits)`}
                              aria-label={`Player ${idx + 1} University ID`}
                              className="flex-1 min-w-0 bg-transparent text-[13px] font-sans font-medium text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none tabular-nums"
                            />
                            {canFillMyId && (
                              <button
                                type="button"
                                onClick={() => handlePlayerIdChange(idx, studentId)}
                                className="text-[11px] font-sans font-semibold px-2.5 py-1 rounded-lg shrink-0 cursor-pointer"
                                style={{
                                  backgroundColor: 'var(--bg-subcard)',
                                  color: 'var(--text-accent)',
                                }}
                              >
                                My ID
                              </button>
                            )}
                            {isRowValid && (
                              <CheckCircle2
                                className="w-4 h-4 shrink-0"
                                style={{ color: 'var(--status-text)' }}
                              />
                            )}
                          </div>
                          {error && (
                            <p
                              className="text-[11px] font-sans pl-1"
                              style={{ color: 'var(--status-danger-text)' }}
                            >
                              {error}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {formError && (
                  <p
                    className="text-[12px] font-sans font-medium rounded-[12px] px-3.5 py-2.5"
                    style={{
                      backgroundColor: 'var(--status-danger-bg)',
                      border: '1px solid var(--status-danger-border)',
                      color: 'var(--status-danger-text)',
                    }}
                  >
                    {formError}
                  </p>
                )}

                {isEditingExisting ? (
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsEditingExisting(false)}
                      className="h-[46px] px-5 rounded-[14px] font-sans font-semibold text-[13px] cursor-pointer"
                      style={{
                        backgroundColor: 'var(--pill-inactive-bg)',
                        border: '1px solid var(--pill-inactive-border)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveBooking(false)}
                      className="flex-1 h-[46px] rounded-[14px] font-sans font-bold text-[13.5px] hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }}
                    >
                      Save Players ({playerCount})
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSaveBooking(false)}
                    className="w-full h-[46px] rounded-[14px] font-sans font-bold text-[13.5px] flex items-center justify-center hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer"
                    style={{
                      backgroundColor: 'var(--btn-primary-bg)',
                      color: 'var(--btn-primary-text)',
                    }}
                  >
                    <span>Book</span>
                  </button>
                )}
              </div>
            )}
          </div>
    </div>
  ) : (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
          {/* Header */}
          <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onBack}
                aria-label="Back to Home"
                className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
                  Padel Court
                </h1>
              </div>
            </div>
          </div>

          <div className="px-5 space-y-5">
            {/* LIVE CIRCULAR SESSION TIMER */}
            <section
              aria-label="Live Session Circular Timer"
              className="rounded-[24px] p-5 flex flex-col items-center text-center relative overflow-hidden"
              style={{
                background: isDark
                  ? 'linear-gradient(160deg, rgba(33, 41, 98, 0.90) 0%, rgba(48, 32, 88, 0.92) 100%)'
                  : 'var(--bg-card)',
                border: isDark
                  ? '1px solid rgba(245, 226, 172, 0.22)'
                  : '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="w-full flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-sans font-semibold tracking-[0.06em] uppercase text-[var(--text-accent)]">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      activeReservation?.status === 'Completed'
                        ? 'bg-emerald-500'
                        : activeReservation?.status === 'Paused'
                          ? 'bg-amber-400'
                          : 'bg-emerald-500 animate-pulse'
                    }`}
                  />
                  {activeReservation
                    ? activeReservation.status === 'Active'
                      ? 'Active Session'
                      : activeReservation.status === 'Paused'
                        ? 'Session Paused'
                        : activeReservation.status === 'Completed'
                          ? 'Session Completed'
                          : 'Session Ready'
                    : 'Live Court Clock'}
                </span>
                <span className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums">
                  {activeReservation
                    ? `${activeReservation.slot.startLabel} – ${activeReservation.slot.endLabel}`
                    : '09:00 AM – 05:00 PM'}
                </span>
              </div>

              {/* Circular Progress Ring */}
              <div className="relative w-[172px] h-[172px] flex items-center justify-center my-1">
                <svg
                  viewBox="0 0 180 180"
                  className="w-full h-full -rotate-90"
                  style={{
                    filter: isDark ? 'drop-shadow(0 0 14px rgba(245, 226, 172, 0.22))' : undefined,
                  }}
                >
                  <circle
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="var(--timer-bg)"
                    stroke="var(--timer-track)"
                    strokeWidth="10"
                  />
                  <circle
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="none"
                    stroke={ringStrokeColor}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    style={{ transition: 'stroke-dashoffset 0.45s linear, stroke 0.25s ease' }}
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
                  <span className="text-[10px] font-sans font-semibold tracking-[0.12em] uppercase text-[var(--text-accent-muted)]">
                    {activeReservation
                      ? `${activeReservation.playerCount} Players`
                      : 'Quarter Slot'}
                  </span>
                  <span className="mt-0.5 font-serif font-bold text-[32px] leading-none text-[var(--text-primary)] tabular-nums tracking-tight">
                    {formatTimerMMSS(remainingSeconds)}
                  </span>
                  <span className="mt-1.5 text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                    {activeReservation?.status === 'Completed' ? 'Time up' : '15:00 min cycle'}
                  </span>
                </div>
              </div>

              {activeReservation ? (
                <div
                  className="w-full mt-3 pt-3 space-y-3"
                  style={{ borderTop: '1px solid var(--border-color)' }}
                >
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {activeReservation.playerIds.map((pid, idx) => (
                      <span
                        key={`${pid}-${idx}`}
                        className="px-2.5 py-1 rounded-lg text-[11.5px] font-sans font-semibold text-[var(--text-accent)] tabular-nums"
                        style={{
                          backgroundColor: 'var(--bg-subcard)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        P{idx + 1}: {pid}
                      </span>
                    ))}
                  </div>

                  {/* Interactive Timer Controls */}
                  <div className="flex items-center justify-center gap-2">
                    {activeReservation.status === 'Active' ? (
                      <button
                        type="button"
                        onClick={() => handlePauseSession(activeReservation.key)}
                        className="h-[38px] px-4 rounded-full text-[12.5px] font-sans font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--pill-inactive-bg)',
                          border: '1px solid var(--pill-inactive-border)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleStartOrResumeSession(activeReservation.key)}
                        className="h-[38px] px-4 rounded-full text-[12.5px] font-sans font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--btn-primary-bg)',
                          color: 'var(--btn-primary-text)',
                        }}
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>
                          {activeReservation.status === 'Completed'
                            ? 'Restart'
                            : activeReservation.status === 'Paused'
                              ? 'Resume'
                              : 'Start Timer'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleResetSessionTimer(activeReservation.key)}
                      aria-label="Reset session timer"
                      className="h-[38px] px-3 rounded-full text-[12px] font-sans font-semibold inline-flex items-center gap-1 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--pill-inactive-bg)',
                        border: '1px solid var(--pill-inactive-border)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </section>

            {/* Instant Live Transition Feedback Banner */}
            <AnimatePresence>
              {liveNotice && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-[14px] px-4 py-2.5 flex items-center justify-between gap-2 text-[11.5px] font-sans font-semibold"
                  style={{
                    backgroundColor: 'var(--status-bg)',
                    border: '1px solid var(--status-border)',
                    color: 'var(--status-text)',
                  }}
                >
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{liveNotice}</span>
                  </span>
                  {slotTab === 'available' && (
                    <button
                      type="button"
                      onClick={() => setSlotTab('booked')}
                      className="underline underline-offset-2 shrink-0 cursor-pointer text-[var(--text-accent)]"
                    >
                      View Booked
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* TWO DEDICATED SECTIONS: AVAILABLE SLOTS vs BOOKED BY PEOPLE */}
            <div
              className="grid grid-cols-2 gap-2.5 p-1.5 rounded-[16px]"
              style={{
                backgroundColor: isDark ? 'var(--bg-card)' : 'var(--bg-card-secondary)',
                border: isDark ? '1px solid var(--border-color)' : '1px solid var(--border-tan)',
              }}
            >
              <button
                type="button"
                onClick={() => setSlotTab('available')}
                className="min-h-[42px] px-3 rounded-[12px] text-[12px] font-sans font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                style={
                  slotTab === 'available'
                    ? {
                        backgroundColor: 'var(--pill-active-bg)',
                        color: 'var(--pill-active-text)',
                        boxShadow: 'var(--shadow-card)',
                      }
                    : {
                        backgroundColor: 'transparent',
                        color: 'var(--text-primary)',
                      }
                }
              >
                <span>Available Slots</span>
              </button>

              <button
                type="button"
                onClick={() => setSlotTab('booked')}
                className="min-h-[42px] px-3 rounded-[12px] text-[12px] font-sans font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                style={
                  slotTab === 'booked'
                    ? {
                        backgroundColor: 'var(--pill-active-bg)',
                        color: 'var(--pill-active-text)',
                        boxShadow: 'var(--shadow-card)',
                      }
                    : {
                        backgroundColor: 'transparent',
                        color: 'var(--text-primary)',
                      }
                }
              >
                <span>Booked by People</span>
              </button>
            </div>

            {slotTab === 'available' ? (
              /* SECTION 1: AVAILABLE (OPEN) FLASHCARDS */
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[12.5px] font-sans font-bold tracking-[0.04em] uppercase text-[var(--text-primary)]">
                    Open Flashcards
                  </h2>
                </div>

                {/* Period Filter Chips */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {(
                    [
                      { id: 'All', label: 'All Times' },
                      { id: 'Morning', label: '9 AM – 12 PM' },
                      { id: 'Afternoon', label: '12 PM – 3 PM' },
                      { id: 'Late', label: '3 PM – 5 PM' },
                    ] as const
                  ).map((tab) => {
                    const active = periodFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPeriodFilter(tab.id)}
                        className="min-h-[36px] px-3 py-1.5 rounded-full text-[11.5px] font-sans font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer"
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

                {/* Live Available Flashcard Grid */}
                {filteredAvailableSlots.length === 0 ? (
                  <div
                    className="rounded-[18px] p-6 text-center space-y-2"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <p className="font-sans font-semibold text-[13.5px] text-[var(--text-primary)]">
                      No open slots left in this period
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {filteredAvailableSlots.map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => openSlotPage(slot)}
                        className="group relative text-left rounded-[18px] p-3.5 flex flex-col justify-between min-h-[114px] transition-transform active:scale-[0.97] cursor-pointer"
                        style={{
                          backgroundColor: isDark ? '#3A3E4A' : '#E2E4E9',
                          border: isDark
                            ? '1px solid rgba(255, 255, 255, 0.16)'
                            : '1px solid #C6CAD3',
                          boxShadow: 'var(--shadow-card)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-1.5 w-full">
                          <span className="text-[10px] font-sans font-semibold uppercase tracking-[0.06em] text-[var(--text-accent-muted)]">
                            15 Min
                          </span>
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold"
                            style={{
                              backgroundColor: 'var(--status-bg)',
                              border: '1px solid var(--status-border)',
                              color: 'var(--status-text)',
                            }}
                          >
                            Open
                          </span>
                        </div>

                        <div className="my-2">
                          <p className="font-serif font-bold text-[16.5px] text-[var(--text-primary)] leading-tight tabular-nums">
                            {slot.startLabel}
                          </p>
                          <p className="mt-0.5 text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                            until {slot.endLabel}
                          </p>
                        </div>

                        <div
                          className="pt-2 w-full flex items-center justify-between text-[11px] font-sans font-semibold"
                          style={{ borderTop: '1px solid var(--border-color)' }}
                        >
                          <span className="text-[var(--text-accent)]">Book Session</span>
                          <span className="text-[var(--text-secondary)] group-hover:translate-x-0.5 transition-transform">
                            →
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            ) : (
              /* SECTION 2: BOOKED BY PEOPLE */
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[12.5px] font-sans font-bold tracking-[0.04em] uppercase text-[var(--text-primary)]">
                    Booked by People
                  </h2>
                </div>

                {bookedSessionsAll.length === 0 ? (
                  <div
                    className="rounded-[18px] p-6 text-center space-y-2"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <p className="font-sans font-semibold text-[13.5px] text-[var(--text-primary)]">
                      No booked sessions right now
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {bookedSessionsAll.map((res) => {
                      const isMine = !res.isOtherGroup;
                      const isTimerTarget = activeBookingKey === res.key;
                      const liveLeft = getEffectiveRemaining(res, nowMs);

                      return (
                        <div
                          key={res.key}
                          className="rounded-[18px] p-4 space-y-3"
                          style={{
                            backgroundColor: isDark ? '#3A3E4A' : '#E2E4E9',
                            border: isMine
                              ? '1.5px solid var(--status-border)'
                              : isDark
                                ? '1px solid rgba(255, 255, 255, 0.16)'
                                : '1px solid #C6CAD3',
                            boxShadow: isTimerTarget
                              ? '0 0 0 2px var(--btn-primary-bg)'
                              : 'var(--shadow-card)',
                          }}
                        >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-serif font-bold text-[15.5px] text-[var(--text-primary)] tabular-nums">
                                    {res.slot.startLabel} – {res.slot.endLabel}
                                  </span>
                                </div>
                                <p className="text-[11px] font-sans text-[var(--text-secondary)] mt-0.5">
                                  {isMine ? 'Your Group' : 'Students Group'} • {res.playerCount} Players
                                </p>
                              </div>

                              <span
                                className="px-2.5 py-1 rounded-full text-[11px] font-sans font-bold tabular-nums"
                                style={
                                  res.status === 'Active' || res.status === 'Completed'
                                    ? {
                                        backgroundColor: 'var(--status-bg)',
                                        border: '1px solid var(--status-border)',
                                        color: 'var(--status-text)',
                                      }
                                    : isMine
                                      ? {
                                          backgroundColor: 'var(--btn-primary-bg)',
                                          color: 'var(--btn-primary-text)',
                                        }
                                      : {
                                          backgroundColor: 'var(--bg-subcard)',
                                          color: 'var(--text-primary)',
                                        }
                                }
                              >
                                {res.status === 'Active'
                                  ? `Live · ${formatTimerMMSS(liveLeft)}`
                                  : res.status}
                              </span>
                            </div>

                            {/* Player IDs */}
                            <div className="flex flex-wrap gap-1.5">
                              {res.playerIds.map((pid, idx) => (
                                <span
                                  key={`${res.key}-${pid}-${idx}`}
                                  className="px-2.5 py-1 rounded-lg text-[11.5px] font-sans font-semibold text-[var(--text-accent)] tabular-nums"
                                  style={{
                                    backgroundColor: 'var(--bg-subcard)',
                                    border: '1px solid var(--border-color)',
                                  }}
                                >
                                  P{idx + 1}: {pid}
                                </span>
                              ))}
                            </div>

                            {/* Instant Controls for user's own booked sessions */}
                            {isMine && (
                              <div
                                className="pt-2 flex items-center gap-2"
                                style={{ borderTop: '1px solid var(--border-color)' }}
                              >
                                <button
                                  type="button"
                                  onClick={() => openSlotPage(res.slot)}
                                  className="flex-1 h-[38px] rounded-[10px] text-[12.5px] font-sans font-semibold cursor-pointer"
                                  style={{
                                    backgroundColor: 'var(--pill-inactive-bg)',
                                    border: '1px solid var(--pill-inactive-border)',
                                    color: 'var(--text-primary)',
                                  }}
                                >
                                  Manage / Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCancelBooking(res.key)}
                                  className="h-[38px] px-3.5 rounded-[10px] text-[12.5px] font-sans font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  style={{
                                    backgroundColor: 'var(--status-danger-bg)',
                                    border: '1px solid var(--status-danger-border)',
                                    color: 'var(--status-danger-text)',
                                  }}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Cancel</span>
                                </button>
                              </div>
                            )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>
    </div>
  );
}

/* ---------------- CAMPUS LIFE VIEW ---------------- */
interface CampusLifeViewProps {
  onBack: () => void;
}

interface EventDriveSubmission {
  fullName: string;
  studentId: string;
  email: string;
  phone: string;
  group: string;
  notes: string;
  submittedAt: string;
}

export function CampusLifeView({ onBack }: CampusLifeViewProps) {
  const { isDark } = useTheme();
  const [activeEvent, setActiveEvent] = useState<CampusEvent | null>(null);
  const [submittedForms, setSubmittedForms] = useState<Record<string, EventDriveSubmission>>({});
  const [formFullName, setFormFullName] = useState('Shady Waleed');
  const [formStudentId, setFormStudentId] = useState('477');
  const [formEmail, setFormEmail] = useState('shady.waleed@uec.edu');
  const [formPhone, setFormPhone] = useState('+20 100 458 2910');
  const [formGroup, setFormGroup] = useState('Computer Science & AI — Group C2');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);

  const openDriveForm = (evt: CampusEvent) => {
    const existing = submittedForms[evt.id];
    setFormFullName(existing?.fullName ?? 'Shady Waleed');
    setFormStudentId(existing?.studentId ?? '477');
    setFormEmail(existing?.email ?? 'shady.waleed@uec.edu');
    setFormPhone(existing?.phone ?? '+20 100 458 2910');
    setFormGroup(existing?.group ?? 'Computer Science & AI — Group C2');
    setFormNotes(existing?.notes ?? '');
    setFormError(null);
    setActiveEvent(evt);
  };

  const handleCopyDriveLink = (evt: CampusEvent) => {
    navigator.clipboard?.writeText(evt.driveFormUrl);
    setCopiedLinkId(evt.id);
    setTimeout(() => {
      setCopiedLinkId((curr) => (curr === evt.id ? null : curr));
    }, 1800);
  };

  const handleSubmitDriveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent) return;
    if (!formFullName.trim() || !formStudentId.trim() || !formEmail.trim()) {
      setFormError('Please fill in your full name, university ID, and email.');
      return;
    }

    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    setSubmittedForms((prev) => ({
      ...prev,
      [activeEvent.id]: {
        fullName: formFullName.trim(),
        studentId: formStudentId.trim(),
        email: formEmail.trim(),
        phone: formPhone.trim(),
        group: formGroup.trim(),
        notes: formNotes.trim(),
        submittedAt: nowLabel,
      },
    }));
    setFormError(null);
  };

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      <div className="px-5 pt-5 pb-4 flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Home"
          className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
          Campus Life
        </h1>
      </div>

      <div className="px-5 space-y-4">
        <div
          className="relative rounded-[18px] overflow-hidden h-[132px]"
          style={{
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <img
            src="/assets/images/campus_concert.jpg"
            alt="UEC Autumn Concert"
            loading="eager"
            decoding="sync"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121646]/95 via-[#121646]/45 to-transparent flex flex-col justify-end p-4">
            <p className="text-[10.5px] font-sans font-semibold tracking-[0.08em] uppercase text-[#DFD0B8]">
              FEATURED THIS WEEK
            </p>
            <p className="text-[15px] font-sans font-bold text-white">
              Events, Hackathons &amp; Student Clubs
            </p>
          </div>
        </div>

        {CAMPUS_EVENTS.map((evt, idx) => {
          const submitted = submittedForms[evt.id];
          const isAccent = idx % 2 === 1;
          return (
            <div
              key={evt.id}
              className="rounded-[18px] p-4 space-y-2.5"
              style={{
                backgroundColor: isAccent ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                border: isAccent
                  ? '1px solid var(--border-accent-card)'
                  : '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div>
                <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)]">
                  {evt.category} • {evt.date} at {evt.time}
                </p>
                <h2 className="mt-0.5 text-[14px] font-sans font-bold text-[var(--text-primary)]">
                  {evt.title}
                </h2>
              </div>

              <div className="flex items-center gap-1.5 text-[11.5px] text-[var(--text-secondary)]">
                <MapPin className="w-3.5 h-3.5 text-[#D9554C] shrink-0" />
                <span>{evt.location}</span>
              </div>

              <button
                type="button"
                onClick={() => openDriveForm(evt)}
                className="w-full h-[42px] rounded-[10px] font-sans font-semibold text-[12.5px] flex items-center justify-center gap-2 transition-all active:scale-[0.985] cursor-pointer"
                style={
                  submitted
                    ? {
                        backgroundColor: 'var(--status-bg)',
                        border: '1px solid var(--status-border)',
                        color: 'var(--status-text)',
                      }
                    : {
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }
                }
              >
                {submitted ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Drive Form Submitted • View Details</span>
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>Open Drive Form &amp; Details</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Google Drive Event Form & Full Details Sheet */}
      <AnimatePresence>
        {activeEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm flex items-end justify-center"
            onClick={() => setActiveEvent(null)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] max-h-[88dvh] overflow-y-auto rounded-t-[26px] p-5 pb-8 space-y-4"
              style={{
                backgroundColor: 'var(--bg-card-solid)',
                borderTop: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              {/* Top Drive Form Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-[10.5px] font-sans font-bold uppercase tracking-[0.06em] text-[var(--text-accent)]">
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span>Google Drive Form • {activeEvent.category}</span>
                  </div>
                  <h2 className="mt-1 font-serif font-bold text-[18px] leading-snug text-[var(--text-primary)]">
                    {activeEvent.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveEvent(null)}
                  aria-label="Close Drive form"
                  className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center cursor-pointer shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Event Full Details Card */}
              <div
                className="rounded-[16px] p-3.5 space-y-2.5 text-[12px] font-sans"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div className="flex items-center gap-2 text-[var(--text-primary)] font-semibold">
                  <Calendar className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                  <span>
                    {activeEvent.date} • {activeEvent.time}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <MapPin className="w-3.5 h-3.5 text-[#D9554C] shrink-0" />
                  <span>{activeEvent.location}</span>
                </div>
                <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <Users className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                  <span>{activeEvent.organizer}</span>
                </div>

                <div className="pt-1 space-y-1">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.05em] text-[var(--text-accent-muted)]">
                    Event Details
                  </p>
                  {activeEvent.highlights.map((item) => (
                    <div
                      key={item}
                      className="flex items-start gap-2 text-[11.5px] text-[var(--text-primary)]"
                    >
                      <Check
                        className="w-3.5 h-3.5 mt-0.5 shrink-0"
                        style={{ color: 'var(--status-text)' }}
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                {/* Drive Form Link Row */}
                <div
                  className="mt-2 rounded-[10px] px-2.5 py-2 flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div className="flex items-center gap-1.5 min-w-0 text-[11px] text-[var(--text-secondary)]">
                    <ExternalLink className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                    <span className="truncate">{activeEvent.driveFormUrl}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyDriveLink(activeEvent)}
                    className="px-2 py-1 rounded-md text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      color: 'var(--text-accent)',
                    }}
                  >
                    {copiedLinkId === activeEvent.id ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Submitted Banner */}
              {submittedForms[activeEvent.id] && (
                <div
                  className="rounded-[14px] p-3 flex items-center gap-2.5 text-[12px] font-sans"
                  style={{
                    backgroundColor: 'var(--status-bg)',
                    border: '1px solid var(--status-border)',
                    color: 'var(--status-text)',
                  }}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <div>
                    <p className="font-bold">Drive Form Response Recorded</p>
                    <p className="text-[11px] opacity-90 tabular-nums">
                      Submitted at {submittedForms[activeEvent.id].submittedAt} • You can update
                      your response below.
                    </p>
                  </div>
                </div>
              )}

              {/* Interactive Google Drive Form Fields */}
              <form onSubmit={handleSubmitDriveForm} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={formFullName}
                    onChange={(e) => setFormFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full h-[42px] rounded-[11px] px-3 text-[13px] font-sans focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                      University ID *
                    </label>
                    <input
                      type="text"
                      value={formStudentId}
                      onChange={(e) => setFormStudentId(e.target.value)}
                      placeholder="e.g. 477"
                      className="w-full h-[42px] rounded-[11px] px-3 text-[13px] font-sans tabular-nums focus:outline-none"
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      placeholder="+20 10..."
                      className="w-full h-[42px] rounded-[11px] px-3 text-[13px] font-sans tabular-nums focus:outline-none"
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                    University Email *
                  </label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="name@uec.edu"
                    className="w-full h-[42px] rounded-[11px] px-3 text-[13px] font-sans focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                    Faculty &amp; Group
                  </label>
                  <input
                    type="text"
                    value={formGroup}
                    onChange={(e) => setFormGroup(e.target.value)}
                    placeholder="Faculty / Group"
                    className="w-full h-[42px] rounded-[11px] px-3 text-[13px] font-sans focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                    Notes / Questions (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder="Any questions or track preferences..."
                    className="w-full rounded-[11px] p-3 text-[12.5px] font-sans focus:outline-none resize-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                {formError && (
                  <p
                    className="text-[11.5px] font-sans font-medium"
                    style={{ color: 'var(--status-danger-text)' }}
                  >
                    {formError}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 h-[44px] rounded-[12px] font-sans font-semibold text-[13px] flex items-center justify-center gap-2 active:scale-[0.985] transition-all cursor-pointer"
                    style={{
                      backgroundColor: 'var(--btn-primary-bg)',
                      color: 'var(--btn-primary-text)',
                    }}
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {submittedForms[activeEvent.id] ? 'Update Form Response' : 'Submit Drive Form'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveEvent(null)}
                    className="h-[44px] px-4 rounded-[12px] font-sans font-semibold text-[13px] cursor-pointer"
                    style={{
                      backgroundColor: 'var(--pill-inactive-bg)',
                      border: '1px solid var(--pill-inactive-border)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    Close
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------- STUDENT QR SCANNER VIEW ---------------- */
interface QrScannerViewProps {
  studentId: string;
  studentName: string;
  studentGroup: string;
  sessions: ScheduleSession[];
  onMarkAttendance: (sessionId: string) => void;
  onBack: () => void;
}

interface ScannedQrRecord {
  id: string;
  rawValue: string;
  scannedAt: string;
  source: 'camera';
  matchedSession?: ScheduleSession;
}

function findMatchingSession(
  rawText: string,
  sessions: ScheduleSession[]
): ScheduleSession | undefined {
  const normalized = rawText.trim().toUpperCase();
  if (!normalized) return undefined;

  // Match exact or embedded course codes (e.g. "CIT014", "UEC-ATTENDANCE:MAT111", URLs)
  return sessions.find((session) => {
    const code = session.code.toUpperCase();
    return (
      normalized === code ||
      normalized.includes(code) ||
      normalized.includes(session.id.toUpperCase())
    );
  });
}

export function QrScannerView({
  studentId,
  studentName,
  studentGroup,
  sessions,
  onMarkAttendance,
  onBack,
}: QrScannerViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'stopped' | 'error'>(
    'starting'
  );
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isPausedForResult, setIsPausedForResult] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastScan, setLastScan] = useState<ScannedQrRecord | null>(null);
  const [scanHistory, setScanHistory] = useState<ScannedQrRecord[]>([]);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const recordDecodedQr = useCallback(
    (rawValue: string) => {
      const cleaned = rawValue.trim();
      if (!cleaned) return;

      const matchedSession = findMatchingSession(cleaned, sessions);
      if (matchedSession) {
        onMarkAttendance(matchedSession.id);
      }

      const nowLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      const entry: ScannedQrRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        rawValue: cleaned,
        scannedAt: nowLabel,
        source: 'camera',
        matchedSession,
      };

      setLastScan(entry);
      setScanHistory((prev) => [entry, ...prev].slice(0, 6));
      setIsPausedForResult(true);
    },
    [onMarkAttendance, sessions]
  );

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopCameraStream();
      setCameraState('starting');
      setCameraError(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraState('error');
        setCameraError('Live camera access is required to scan QR codes on this device.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraState('active');
      } catch (err) {
        const message =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Camera permission is required to scan QR codes. Please allow camera access and retry.'
            : 'Unable to open camera on this device. Please ensure a camera is connected and retry.';
        setCameraState('error');
        setCameraError(message);
      }
    },
    [stopCameraStream]
  );

  useEffect(() => {
    void startCamera(facingMode);
    return () => {
      stopCameraStream();
    };
  }, [facingMode, startCamera, stopCameraStream]);

  // Continuous QR frame decode loop when camera is active and not paused on a result
  useEffect(() => {
    if (cameraState !== 'active' || isPausedForResult) return;

    const intervalId = setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2 || video.videoWidth === 0) return;

      const rawW = video.videoWidth;
      const rawH = video.videoHeight;
      const scale = Math.min(1, 480 / rawW);
      const width = Math.max(1, Math.round(rawW * scale));
      const height = Math.max(1, Math.round(rawH * scale));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      const decoded = jsQR(imageData.data, width, height, {
        inversionAttempts: 'dontInvert',
      });

      if (decoded?.data) {
        recordDecodedQr(decoded.data);
      }
    }, 350);

    return () => clearInterval(intervalId);
  }, [cameraState, isPausedForResult, recordDecodedQr]);

  const handleCopyValue = (id: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 1800);
  };

  const handleResumeScanning = () => {
    setIsPausedForResult(false);
    if (cameraState === 'stopped') {
      void startCamera(facingMode);
    }
  };

  const { isDark } = useTheme();
  const isUrl = (text: string) => /^https?:\/\//i.test(text);

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
              QR Scanner
            </h1>
            <p className="text-[11px] font-sans text-[var(--text-accent-muted)] truncate tabular-nums">
              {studentName} • ID {studentId} • Group {studentGroup}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))}
          aria-label="Flip camera"
          className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition-opacity hover:opacity-80 cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-accent)',
          }}
        >
          <SwitchCamera className="w-5 h-5" />
        </button>
      </div>

      <div className="px-5 space-y-4">
        {/* Live Camera Scanner Frame */}
        <div
          className="rounded-[24px] p-4 space-y-3.5"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[var(--text-accent)]">
              <ScanLine className="w-4 h-4" />
              <span className="text-[12px] font-sans font-semibold">
                Scan Lecture or Campus QR Code
              </span>
            </div>
            <span
              className="px-2.5 py-0.5 rounded-full text-[10.5px] font-sans font-semibold"
              style={
                cameraState === 'active' && !isPausedForResult
                  ? {
                      backgroundColor: 'var(--status-bg)',
                      border: '1px solid var(--status-border)',
                      color: 'var(--status-text)',
                    }
                  : {
                      backgroundColor: 'var(--bg-subcard)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              {cameraState === 'active'
                ? isPausedForResult
                  ? 'Paused'
                  : 'Camera Live'
                : cameraState === 'starting'
                  ? 'Starting...'
                  : 'Camera Off'}
            </span>
          </div>

          {/* Camera Viewport */}
          <div
            className="relative w-full aspect-square max-h-[290px] rounded-[20px] overflow-hidden bg-[#0A1136] flex items-center justify-center"
            style={{ border: '1px solid var(--border-color)' }}
          >
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${
                cameraState === 'active' ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* Viewfinder Corner Brackets & Scan Laser */}
            {cameraState === 'active' && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="relative w-[68%] h-[68%]">
                  <span className="absolute top-0 left-0 w-7 h-7 border-t-[3.5px] border-l-[3.5px] border-[#FAEEBE] rounded-tl-xl" />
                  <span className="absolute top-0 right-0 w-7 h-7 border-t-[3.5px] border-r-[3.5px] border-[#FAEEBE] rounded-tr-xl" />
                  <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3.5px] border-l-[3.5px] border-[#FAEEBE] rounded-bl-xl" />
                  <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3.5px] border-r-[3.5px] border-[#FAEEBE] rounded-br-xl" />

                  {!isPausedForResult && (
                    <motion.div
                      animate={{ y: [10, 170, 10] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute inset-x-2 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#FAEEBE] to-transparent shadow-[0_0_12px_#FAEEBE]"
                    />
                  )}
                </div>
              </div>
            )}

            {/* Non-active / Error Overlay */}
            {cameraState !== 'active' && (
              <div className="absolute inset-0 p-5 flex flex-col items-center justify-center text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-[#FAEEBE]">
                  {cameraState === 'error' ? (
                    <XCircle className="w-7 h-7 text-amber-300" />
                  ) : (
                    <Camera className="w-7 h-7" />
                  )}
                </div>
                <p className="text-[13px] font-sans text-white/85 leading-relaxed max-w-[260px]">
                  {cameraError ||
                    (cameraState === 'starting'
                      ? 'Initializing camera scanner...'
                      : 'Camera scanner is paused.')}
                </p>
                <button
                  type="button"
                  onClick={() => void startCamera(facingMode)}
                  className="h-[40px] px-4 rounded-xl bg-[#FAEEBE] text-[#1A1B38] text-[13px] font-sans font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:brightness-105"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{cameraState === 'error' ? 'Retry Camera' : 'Start Camera'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Camera-Only Control */}
          <button
            type="button"
            onClick={() => {
              if (cameraState === 'active') {
                stopCameraStream();
                setCameraState('stopped');
              } else {
                setIsPausedForResult(false);
                void startCamera(facingMode);
              }
            }}
            className="w-full h-[44px] rounded-[12px] text-[13px] font-sans font-semibold flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-85"
            style={{
              backgroundColor: 'var(--bg-subcard)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <Camera className="w-4 h-4 text-[var(--text-accent)]" />
            <span>{cameraState === 'active' ? 'Stop Camera' : 'Open Camera'}</span>
          </button>
        </div>

        {/* Latest Decoded QR Result */}
        {lastScan && (
          <div
            className="rounded-[20px] p-4 space-y-3"
            style={{
              backgroundColor: lastScan.matchedSession ? 'var(--status-bg)' : 'var(--bg-card)',
              border: lastScan.matchedSession
                ? '1px solid var(--status-border)'
                : '1px solid var(--border-color)',
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {lastScan.matchedSession ? (
                  <CheckCircle2
                    className="w-5 h-5 shrink-0"
                    style={{ color: 'var(--status-text)' }}
                  />
                ) : (
                  <QrCode className="w-5 h-5 text-[var(--text-accent)] shrink-0" />
                )}
                <div>
                  <p className="text-[13px] font-sans font-bold text-[var(--text-primary)]">
                    {lastScan.matchedSession
                      ? 'Attendance Recorded'
                      : 'QR Code Scanned'}
                  </p>
                  <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                    {lastScan.scannedAt} • via {lastScan.source}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleResumeScanning}
                className="h-[34px] px-3 rounded-lg text-[11px] font-sans font-semibold cursor-pointer shrink-0"
                style={{
                  backgroundColor: 'var(--pill-inactive-bg)',
                  border: '1px solid var(--pill-inactive-border)',
                  color: 'var(--text-primary)',
                }}
              >
                Scan Next
              </button>
            </div>

            {lastScan.matchedSession ? (
              <div
                className="rounded-[14px] p-3 space-y-1"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <p
                  className="text-[11px] font-sans font-semibold"
                  style={{ color: 'var(--status-text)' }}
                >
                  {lastScan.matchedSession.code} • {lastScan.matchedSession.type}
                </p>
                <p className="text-[13.5px] font-sans font-bold text-[var(--text-primary)]">
                  {lastScan.matchedSession.title}
                </p>
                <p className="text-[11px] font-sans text-[var(--text-secondary)]">
                  {lastScan.matchedSession.instructor} • {lastScan.matchedSession.location}
                </p>
              </div>
            ) : (
              <div
                className="rounded-[14px] p-3 flex items-center justify-between gap-2"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <p className="text-[12px] font-sans text-[var(--text-primary)] break-all">
                  {lastScan.rawValue}
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyValue(lastScan.id, lastScan.rawValue)}
                    aria-label="Copy scanned text"
                    className="w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-accent)',
                    }}
                  >
                    {copiedId === lastScan.id ? (
                      <Check className="w-4 h-4" style={{ color: 'var(--status-text)' }} />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                  {isUrl(lastScan.rawValue) && (
                    <a
                      href={lastScan.rawValue}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Open scanned link"
                      className="w-9 h-9 rounded-lg flex items-center justify-center"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Recent Scan History */}
        {scanHistory.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-sans font-semibold uppercase tracking-wider text-[var(--text-accent-muted)]">
              Recent Scans
            </p>
            <div className="space-y-2">
              {scanHistory.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[14px] px-3.5 py-2.5 flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div className="min-w-0">
                    <p className="text-[12px] font-sans font-semibold text-[var(--text-primary)] truncate">
                      {item.matchedSession
                        ? `${item.matchedSession.code} — ${item.matchedSession.title}`
                        : item.rawValue}
                    </p>
                    <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                      {item.matchedSession ? 'Attendance Checked In' : 'Scanned QR'} •{' '}
                      {item.scannedAt}
                    </p>
                  </div>
                  <span
                    className="text-[10.5px] font-sans font-semibold shrink-0"
                    style={{ color: 'var(--status-text)' }}
                  >
                    {item.matchedSession ? 'Present' : 'Decoded'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- CAMPUS MAP VIEW ---------------- */
interface CampusMapViewProps {
  onBack?: () => void;
}

type MapCategoryFilter = 'All' | CampusBuilding['category'];

export function CampusMapView({ onBack }: CampusMapViewProps) {
  const { isDark } = useTheme();
  const [activeLayer, setActiveLayer] = useState<CampusMapLayer>('aerial-3d');
  const [selected, setSelected] = useState<CampusBuilding>(
    CAMPUS_BUILDINGS.find((b) => b.id === '3d-main') ?? CAMPUS_BUILDINGS[0]
  );
  const [showPins, setShowPins] = useState(true);
  const [is3dTilt, setIs3dTilt] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<MapCategoryFilter>('All');

  const activeMapMeta = CAMPUS_MAP_IMAGES[activeLayer];
  const layerOrder: CampusMapLayer[] = ['aerial-3d', 'site-plan'];
  const layerPins = CAMPUS_BUILDINGS.filter((b) => b.mapLayer === activeLayer);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const directoryBuildings = CAMPUS_BUILDINGS.filter((b) => {
    const matchesCategory = categoryFilter === 'All' || b.category === categoryFilter;
    if (!matchesCategory) return false;
    if (normalizedQuery) {
      return (
        b.name.toLowerCase().includes(normalizedQuery) ||
        b.code.toLowerCase().includes(normalizedQuery) ||
        b.description.toLowerCase().includes(normalizedQuery)
      );
    }
    return b.mapLayer === activeLayer;
  });

  const handleSwitchLayer = (nextLayer: CampusMapLayer) => {
    setActiveLayer(nextLayer);
    setZoom(1);
    if (selected.mapLayer !== nextLayer) {
      const firstOnLayer = CAMPUS_BUILDINGS.find((b) => b.mapLayer === nextLayer);
      if (firstOnLayer) setSelected(firstOnLayer);
    }
  };

  const handleSelectBuilding = (bld: CampusBuilding) => {
    setSelected(bld);
    if (bld.mapLayer !== activeLayer) {
      setActiveLayer(bld.mapLayer);
      setZoom(1);
    }
  };

  const handleZoomIn = () => setZoom((z) => Math.min(2.4, Number((z + 0.35).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))));

  const useTiltedSitePlan = activeLayer === 'site-plan' && is3dTilt && zoom === 1;

  const renderInteractiveMapCanvas = (fullMode: boolean) => (
    <div
      className={`relative w-full overflow-auto rounded-[20px] transition-all duration-300 ${
        fullMode ? 'max-h-[72dvh]' : ''
      } ${useTiltedSitePlan ? 'px-3 pt-2 pb-6' : ''}`}
      style={{
        background: useTiltedSitePlan
          ? isDark
            ? 'radial-gradient(circle at 50% 45%, rgba(65, 82, 165, 0.25) 0%, #101428 85%)'
            : 'radial-gradient(circle at 50% 45%, #E4ECFA 0%, #CBD6E8 90%)'
          : isDark
            ? '#121528'
            : '#E9EEF2',
        border: isDark ? '1px solid var(--border-color)' : '1px solid var(--border-tan)',
        boxShadow: 'var(--shadow-card)',
        perspective: useTiltedSitePlan ? '920px' : undefined,
      }}
    >
      <div
        className={`relative transition-all duration-300 ease-out ${
          useTiltedSitePlan ? 'rounded-[14px] overflow-visible' : ''
        }`}
        style={{
          width: `${Math.round(zoom * 100)}%`,
          aspectRatio: activeMapMeta.aspectRatio,
          transform: useTiltedSitePlan
            ? 'rotateX(28deg) rotateZ(-5deg) scale(0.94)'
            : undefined,
          transformStyle: useTiltedSitePlan ? 'preserve-3d' : undefined,
          boxShadow: useTiltedSitePlan
            ? isDark
              ? '0 22px 32px rgba(0, 0, 0, 0.65), 0 8px 0 0 #262E54'
              : '0 22px 30px rgba(24, 34, 68, 0.28), 0 8px 0 0 #8E9BB2'
            : undefined,
        }}
      >
        <img
          src={activeMapMeta.src}
          alt={activeMapMeta.title}
          loading="eager"
          decoding="sync"
          className={`w-full h-full object-cover select-none block ${
            useTiltedSitePlan ? 'rounded-[14px]' : ''
          } ${
            activeLayer === 'aerial-3d'
              ? isDark
                ? 'contrast-[1.12] saturate-[1.2] brightness-[0.94]'
                : 'contrast-[1.12] saturate-[1.24] brightness-[0.98]'
              : isDark
                ? 'brightness-[0.95] contrast-[1.04]'
                : 'contrast-[1.03] saturate-[1.06]'
          }`}
          draggable={false}
        />

        {showPins &&
          layerPins.map((bld) => {
            const isSelected = bld.id === selected.id;
            return (
              <button
                key={bld.id}
                type="button"
                onClick={() => handleSelectBuilding(bld)}
                aria-label={`Select ${bld.name}`}
                style={{
                  left: `${bld.x}%`,
                  top: `${bld.y}%`,
                  transform: useTiltedSitePlan
                    ? 'translate(-50%, -100%) rotateX(-24deg) translateZ(12px)'
                    : 'translate(-50%, -100%)',
                }}
                className={`group absolute flex flex-col items-center transition-all cursor-pointer ${
                  isSelected ? 'z-30 scale-110' : 'z-10 hover:scale-105'
                }`}
              >
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] font-sans font-bold tracking-tight whitespace-nowrap shadow-md ${
                    isSelected ? 'ring-2 ring-[#FAEEBE]/60' : ''
                  }`}
                  style={
                    isSelected
                      ? {
                          backgroundColor: 'var(--pill-active-bg)',
                          color: 'var(--pill-active-text)',
                          border: '1.5px solid #FFFFFF',
                        }
                      : {
                          backgroundColor: isDark
                            ? 'rgba(18, 22, 49, 0.90)'
                            : 'rgba(26, 27, 56, 0.88)',
                          color: '#FAEEBE',
                          border: '1px solid rgba(250, 238, 190, 0.6)',
                        }
                  }
                >
                  {bld.code}
                </span>
                <span
                  className="w-[1.5px] h-[5px]"
                  style={{
                    backgroundColor: isSelected ? '#FFFFFF' : 'rgba(250, 238, 190, 0.85)',
                  }}
                />
                <span
                  className={`w-2 h-2 rounded-full shadow-sm ${
                    isSelected ? 'ring-4 ring-[#FAEEBE]/45' : ''
                  }`}
                  style={{
                    backgroundColor: isSelected ? 'var(--pill-active-bg)' : '#FAEEBE',
                    border: '1.5px solid #1A1B38',
                  }}
                />
              </button>
            );
          })}
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Home"
              className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
              3D Campus Map
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsFullscreen(true)}
          aria-label="Expand full campus map"
          className="min-w-[40px] min-h-[40px] px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-[11.5px] font-sans font-semibold transition-opacity hover:opacity-85 cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-accent)',
          }}
        >
          <Maximize2 className="w-4 h-4" />
          <span>Expand</span>
        </button>
      </div>

      <div className="px-5 space-y-4">
        {/* Map Layer Switcher: 3D Campus (Primary) vs Site Plan (3D / 2D) */}
        <div
          role="tablist"
          aria-label="Campus map view mode"
          className="grid grid-cols-2 gap-1.5 p-1 rounded-[15px]"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          {layerOrder.map((layer) => {
            const meta = CAMPUS_MAP_IMAGES[layer];
            const active = activeLayer === layer;
            const count = CAMPUS_BUILDINGS.filter((b) => b.mapLayer === layer).length;
            return (
              <button
                key={layer}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSwitchLayer(layer)}
                className="h-[42px] rounded-[11px] px-2.5 flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold transition-all cursor-pointer"
                style={
                  active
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
                {layer === 'aerial-3d' ? (
                  <Box className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">{meta.title}</span>
                <span className="text-[10px] font-semibold opacity-75 tabular-nums">
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Interactive Map Container */}
        <div className="space-y-2">
          {renderInteractiveMapCanvas(false)}

          {/* Compact Map Toolbar (Zoom + 3D Tilt Toggle + Pins Toggle) */}
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoom <= 1}
                aria-label="Zoom out map"
                className="h-[36px] w-[36px] rounded-[11px] flex items-center justify-center disabled:opacity-40 cursor-pointer transition-opacity"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span
                className="h-[36px] px-2.5 rounded-[11px] flex items-center text-[11px] font-sans font-bold tabular-nums"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-accent)',
                }}
              >
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoom >= 2.4}
                aria-label="Zoom in map"
                className="h-[36px] w-[36px] rounded-[11px] flex items-center justify-center disabled:opacity-40 cursor-pointer transition-opacity"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              {zoom > 1 && (
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  className="h-[36px] px-2.5 rounded-[11px] text-[11px] font-sans font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Reset
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {activeLayer === 'site-plan' && (
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setIs3dTilt((prev) => !prev);
                  }}
                  className="h-[36px] px-2.5 rounded-[11px] flex items-center gap-1.5 text-[11.5px] font-sans font-semibold cursor-pointer transition-colors"
                  style={
                    is3dTilt
                      ? {
                          backgroundColor: 'var(--pill-active-bg)',
                          color: 'var(--pill-active-text)',
                        }
                      : {
                          backgroundColor: 'var(--bg-card)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)',
                        }
                  }
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>{is3dTilt ? '3D Tilt' : 'Flat 2D'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowPins((prev) => !prev)}
                className="h-[36px] px-3 rounded-[11px] flex items-center gap-1.5 text-[11.5px] font-sans font-semibold cursor-pointer transition-colors"
                style={
                  showPins
                    ? {
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-accent)',
                      }
                    : {
                        backgroundColor: 'var(--pill-active-bg)',
                        color: 'var(--pill-active-text)',
                      }
                }
              >
                {showPins ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{showPins ? 'Pins On' : 'Clean Map'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Selected Building Detail Card */}
        <div
          className="rounded-[18px] p-4 space-y-2"
          style={{
            backgroundColor: 'var(--bg-card-secondary)',
            border: isDark ? '1px solid var(--border-color)' : '1px solid var(--border-tan)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="px-2 py-0.5 rounded-md text-[10px] font-sans font-bold uppercase tracking-wide"
                  style={{
                    backgroundColor: 'var(--pill-active-bg)',
                    color: 'var(--pill-active-text)',
                  }}
                >
                  {selected.code}
                </span>
                <p className="text-[10.5px] font-sans font-semibold uppercase tracking-wide text-[var(--text-accent-muted)]">
                  {selected.category} • {selected.walkTime} walk •{' '}
                  {selected.mapLayer === 'aerial-3d' ? '3D Campus' : 'Site Plan'}
                </p>
              </div>
              <h2 className="mt-1 text-[15px] font-sans font-bold text-[var(--text-primary)] leading-snug">
                {selected.name}
              </h2>
            </div>
            <span className="text-[11px] font-sans text-[var(--text-primary)] tabular-nums shrink-0 flex items-center gap-1 pt-0.5">
              <Clock className="w-3.5 h-3.5 text-[var(--text-accent)]" />
              {selected.hours}
            </span>
          </div>
        </div>

        {/* Search & Category Filter for Campus Locations */}
        <div className="space-y-2.5">
          <div
            className="h-[44px] rounded-[14px] px-3.5 flex items-center gap-2.5"
            style={{
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-color)',
            }}
          >
            <Search className="w-4 h-4 text-[var(--text-accent-muted)] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Main Dome, C1–C4, Padel, Solar, Tower..."
              aria-label="Search campus locations"
              className="flex-1 min-w-0 bg-transparent text-[13px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {(['All', 'Academic', 'Library', 'Sports', 'Wellbeing', 'Facilities'] as MapCategoryFilter[]).map(
              (cat) => {
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className="h-[34px] px-3 rounded-full text-[11.5px] font-sans font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--pill-active-bg)',
                            color: 'var(--pill-active-text)',
                          }
                        : {
                            backgroundColor: 'var(--bg-card)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    {cat}
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* Directory List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <p className="text-[11px] font-sans font-semibold uppercase tracking-[0.06em] text-[var(--text-accent-muted)]">
              {normalizedQuery
                ? `Matching Locations (${directoryBuildings.length})`
                : `${activeMapMeta.title} Directory (${directoryBuildings.length})`}
            </p>
            <span className="text-[10.5px] font-sans text-[var(--text-secondary)]">
              Tap to locate in 3D
            </span>
          </div>

          {directoryBuildings.length === 0 ? (
            <div
              className="rounded-[16px] p-5 text-center space-y-1.5"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
              }}
            >
              <MapPin className="w-5 h-5 mx-auto text-[var(--text-accent-muted)]" />
              <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)]">
                No matching buildings
              </p>
              <p className="text-[11.5px] font-sans text-[var(--text-secondary)]">
                Try clearing the category filter or switching between 3D Campus &amp; Site Plan.
              </p>
            </div>
          ) : (
            directoryBuildings.map((bld, idx) => {
              const isSelected = bld.id === selected.id;
              const isAccent = idx % 2 === 0;
              return (
                <button
                  key={bld.id}
                  type="button"
                  onClick={() => handleSelectBuilding(bld)}
                  className="w-full text-left rounded-[14px] px-4 py-3 flex items-center justify-between gap-3 transition-all cursor-pointer"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--bg-card-accent)'
                      : isAccent
                        ? 'var(--bg-card-accent)'
                        : 'var(--bg-card)',
                    border: isSelected
                      ? '1.5px solid var(--btn-primary-bg)'
                      : isAccent
                        ? '1px solid var(--border-accent-card)'
                        : '1px solid var(--border-color)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="min-w-[44px] h-[30px] px-2 rounded-[10px] flex items-center justify-center text-[10px] font-sans font-bold shrink-0"
                      style={
                        isSelected
                          ? {
                              backgroundColor: 'var(--pill-active-bg)',
                              color: 'var(--pill-active-text)',
                            }
                          : {
                              backgroundColor: 'var(--bg-subcard)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-accent)',
                            }
                      }
                    >
                      {bld.code}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)] truncate">
                        {bld.name}
                      </p>
                      <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate">
                        {bld.category} • {bld.hours}
                        {normalizedQuery
                          ? ` • ${bld.mapLayer === 'aerial-3d' ? '3D Campus' : 'Site Plan'}`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-sans font-semibold text-[var(--text-accent)] shrink-0 tabular-nums">
                    {bld.walkTime}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Fullscreen Map Inspection Modal */}
      <AnimatePresence>
        {isFullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3"
          >
            <div
              className="w-full max-w-[430px] rounded-[24px] p-4 space-y-3"
              style={{
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-color)',
                boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-sans font-semibold uppercase tracking-wide text-[var(--text-accent-muted)]">
                    Full View • {activeMapMeta.title}
                  </p>
                  <h2 className="text-[15px] font-serif font-bold text-[var(--text-primary)] truncate">
                    {selected.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsFullscreen(false)}
                  aria-label="Close full campus map"
                  className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Layer Switcher inside Fullscreen */}
              <div className="grid grid-cols-2 gap-1.5">
                {layerOrder.map((layer) => {
                  const meta = CAMPUS_MAP_IMAGES[layer];
                  const active = activeLayer === layer;
                  return (
                    <button
                      key={layer}
                      type="button"
                      onClick={() => handleSwitchLayer(layer)}
                      className="h-[36px] rounded-[11px] text-[11.5px] font-sans font-bold cursor-pointer"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--pill-active-bg)',
                              color: 'var(--pill-active-text)',
                            }
                          : {
                              backgroundColor: 'var(--bg-card)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-secondary)',
                            }
                      }
                    >
                      {meta.title}
                    </button>
                  );
                })}
              </div>

              {renderInteractiveMapCanvas(true)}

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleZoomOut}
                    disabled={zoom <= 1}
                    aria-label="Zoom out fullscreen map"
                    className="h-[38px] px-3 rounded-xl text-[12px] font-sans font-semibold disabled:opacity-40 cursor-pointer flex items-center gap-1"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="text-[11.5px] font-sans font-bold text-[var(--text-accent)] tabular-nums px-1">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={handleZoomIn}
                    disabled={zoom >= 2.4}
                    aria-label="Zoom in fullscreen map"
                    className="h-[38px] px-3 rounded-xl text-[12px] font-sans font-semibold disabled:opacity-40 cursor-pointer flex items-center gap-1"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {activeLayer === 'site-plan' && (
                    <button
                      type="button"
                      onClick={() => {
                        setZoom(1);
                        setIs3dTilt((p) => !p);
                      }}
                      className="h-[38px] px-3 rounded-xl text-[12px] font-sans font-semibold cursor-pointer flex items-center gap-1.5"
                      style={
                        is3dTilt
                          ? {
                              backgroundColor: 'var(--pill-active-bg)',
                              color: 'var(--pill-active-text)',
                            }
                          : {
                              backgroundColor: 'var(--bg-card)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-primary)',
                            }
                      }
                    >
                      <Box className="w-3.5 h-3.5" />
                      <span>{is3dTilt ? '3D' : '2D'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowPins((p) => !p)}
                    className="h-[38px] px-3.5 rounded-xl text-[12px] font-sans font-semibold cursor-pointer flex items-center gap-1.5"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-accent)',
                    }}
                  >
                    {showPins ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{showPins ? 'Hide Pins' : 'Show Pins'}</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------- MORE / STUDENT HUB VIEW ---------------- */
interface MoreViewProps {
  studentId: string;
  role: string;
  studentName: string;
  studentGroup: string;
  avatarUrl: string;
  onOpenNotifications: () => void;
  onNavigateTab: (
    tab: 'profile' | 'lectures' | 'assignments' | 'padel' | 'cafeteria' | 'campus-life'
  ) => void;
  onBack?: () => void;
  onSignOut: () => void;
}

export function MoreView({
  studentId,
  role,
  studentName,
  studentGroup,
  avatarUrl,
  onOpenNotifications,
  onNavigateTab,
  onBack,
  onSignOut,
}: MoreViewProps) {
  const { theme, isDark, setTheme } = useTheme();

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      <div className="px-5 pt-6 pb-4 flex items-center gap-2">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
          Student Hub
        </h1>
      </div>

      <div className="px-5 space-y-4">
        {/* Profile Summary Card (clickable to open My Profile) */}
        <button
          type="button"
          onClick={() => onNavigateTab('profile')}
          className="w-full text-left rounded-[18px] p-4 flex items-center gap-3.5 transition-opacity hover:opacity-90 cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <img
            src={avatarUrl}
            alt={studentName}
            loading="eager"
            decoding="sync"
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-full object-cover shrink-0"
            style={{ border: '2px solid var(--border-tan)' }}
          />
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-sans font-bold text-[var(--text-primary)] truncate">
              {studentName}
            </h2>
            <p className="text-[11.5px] font-sans text-[var(--text-accent-muted)] tabular-nums">
              {role || 'Student'} • ID: {studentId} • Group {studentGroup}
            </p>
            <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate">
              Computer Science &amp; Information Technology
            </p>
          </div>
          <span className="text-[11.5px] font-sans font-semibold text-[var(--text-accent)] shrink-0">
            Edit
          </span>
        </button>

        {/* Academic Snapshot */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { icon: Award, value: '3.74', label: 'CGPA' },
            { icon: Calendar, value: '5', label: 'Courses' },
            { icon: UserCheck, value: '87.5%', label: 'Attendance' },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            const isAccent = idx === 1;
            return (
              <div
                key={stat.label}
                className="rounded-[14px] p-3 text-center"
                style={{
                  backgroundColor: isAccent ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                  border: isAccent
                    ? '1px solid var(--border-accent-card)'
                    : '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <Icon className="w-4 h-4 text-[var(--text-accent)] mx-auto" />
                <p className="mt-1 text-[15px] font-bold text-[var(--text-primary)] tabular-nums">
                  {stat.value}
                </p>
                <p className="text-[10.5px] text-[var(--text-secondary)]">{stat.label}</p>
              </div>
            );
          })}
        </div>

        {/* Appearance / Dual-Theme Switcher Card */}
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
              <Sun className="w-3.5 h-3.5 shrink-0" />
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
              <Moon className="w-3.5 h-3.5 shrink-0" />
              <span>Dark Mode</span>
            </button>
          </div>
        </div>

        {/* Quick Links */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => onNavigateTab('profile')}
            className="w-full h-[46px] rounded-[14px] px-4 flex items-center justify-between text-[13px] font-semibold transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card-secondary)',
              border: isDark ? '1px solid var(--border-color)' : '1px solid var(--border-tan)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <span>My Profile &amp; Photo</span>
            <span className="text-[var(--text-accent)] text-[11.5px] font-bold">Edit</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('lectures')}
            className="w-full h-[46px] rounded-[14px] px-4 flex items-center justify-between text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <span>Courses &amp; Slides</span>
            <span className="text-[var(--text-accent)] text-[11.5px] font-semibold">Open</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('assignments')}
            className="w-full h-[46px] rounded-[14px] px-4 flex items-center justify-between text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card-accent)',
              border: '1px solid var(--border-accent-card)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <span>Assignments &amp; Deadlines</span>
            <span className="text-[var(--text-accent)] text-[11.5px] font-semibold">Open</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('cafeteria')}
            className="w-full h-[46px] rounded-[14px] px-4 flex items-center justify-between text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <span>Cafeteria Pickup Ordering</span>
            <span className="text-[var(--text-accent)] text-[11.5px] font-semibold">Open</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('padel')}
            className="w-full h-[46px] rounded-[14px] px-4 flex items-center justify-between text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card-accent)',
              border: '1px solid var(--border-accent-card)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <span>Padel Courts Booking</span>
            <span className="text-[var(--text-accent)] text-[11.5px] font-semibold">Open</span>
          </button>
          <button
            type="button"
            onClick={onOpenNotifications}
            className="w-full h-[46px] rounded-[14px] px-4 flex items-center justify-between text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <span className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[var(--text-accent)]" />
              <span>Outlook Mail &amp; Alerts</span>
            </span>
            <span className="text-[var(--text-accent)] text-[11px] font-semibold">
              Not Connected
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('campus-life')}
            className="w-full h-[46px] rounded-[14px] px-4 flex items-center justify-between text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card-accent)',
              border: '1px solid var(--border-accent-card)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <span className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--text-accent)]" />
              <span>Campus Life &amp; Events</span>
            </span>
            <span className="text-[var(--text-accent)] text-[11.5px] font-semibold">Explore</span>
          </button>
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
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
