import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Link2Off,
  Mail,
  RefreshCw,
} from 'lucide-react';
import { OutlookMessage } from '../data/campusData';
import { useTheme } from '../context/ThemeContext';

interface OutlookNotificationsViewProps {
  studentEmail: string;
  messages: OutlookMessage[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onBack: () => void;
}

type MailFilter = 'All' | 'Unread' | 'Academic';

export function OutlookNotificationsView({
  studentEmail,
  messages,
  onMarkRead,
  onMarkAllRead,
  onBack,
}: OutlookNotificationsViewProps) {
  const { isDark } = useTheme();
  const [filter, setFilter] = useState<MailFilter>('All');
  const [expandedId, setExpandedId] = useState<string | null>(messages[0]?.id ?? null);
  const [connectNotice, setConnectNotice] = useState(false);

  const unreadCount = useMemo(
    () => messages.filter((m) => m.unread).length,
    [messages]
  );

  const filteredMessages = useMemo(() => {
    if (filter === 'Unread') return messages.filter((m) => m.unread);
    if (filter === 'Academic') return messages.filter((m) => m.category === 'Academic');
    return messages;
  }, [messages, filter]);

  const handleToggleMessage = (msg: OutlookMessage) => {
    if (msg.unread) {
      onMarkRead(msg.id);
    }
    setExpandedId((curr) => (curr === msg.id ? null : msg.id));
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
              Outlook Notifications
            </h1>
            <p className="text-[11px] font-sans font-semibold text-[var(--text-accent-muted)] truncate">
              {studentEmail}
            </p>
          </div>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="min-h-[36px] px-3 rounded-xl text-[12px] font-sans font-semibold cursor-pointer shrink-0 transition-opacity hover:opacity-80"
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
        {/* Outlook Connection Status Banner (Not Connected Yet) */}
        <section
          aria-label="Outlook connection status"
          className="rounded-[20px] p-4 space-y-3"
          style={{
            background: isDark
              ? 'linear-gradient(145deg, rgba(31, 44, 106, 0.92) 0%, rgba(44, 28, 86, 0.94) 100%)'
              : 'var(--bg-card)',
            border: isDark
              ? '1px solid rgba(245, 226, 172, 0.25)'
              : '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-11 h-11 rounded-[13px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: isDark ? 'rgba(14, 116, 214, 0.22)' : '#E5EFFC',
                  border: isDark
                    ? '1px solid rgba(96, 165, 250, 0.35)'
                    : '1px solid #BFDBFE',
                  color: isDark ? '#93C5FD' : '#0F6CBD',
                }}
              >
                <Mail className="w-5 h-5" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] leading-tight">
                  Microsoft Outlook Mail
                </p>
              </div>
            </div>

            <span
              className="px-2.5 py-1 rounded-full text-[10.5px] font-sans font-bold inline-flex items-center gap-1 shrink-0"
              style={{
                backgroundColor: 'var(--status-pending-bg)',
                color: 'var(--status-pending-text)',
              }}
            >
              <Link2Off className="w-3 h-3" />
              <span>Not Connected</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setConnectNotice(true)}
            className="w-full h-[40px] rounded-[11px] font-sans font-bold text-[12.5px] flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer"
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-text)',
            }}
          >
            <RefreshCw className="w-4 h-4" />
            <span>Connect Outlook Account</span>
          </button>

          {connectNotice && (
            <div
              role="status"
              className="rounded-[11px] px-3 py-2 text-[12px] font-sans font-medium flex items-center gap-2"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-accent)',
              }}
            >
              <Bell className="w-4 h-4 shrink-0" />
              <span>
                Outlook OAuth integration is not linked right now — showing offline campus inbox preview.
              </span>
            </div>
          )}
        </section>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {(['All', 'Unread', 'Academic'] as const).map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className="min-h-[36px] px-3.5 py-1.5 rounded-full text-[12px] font-sans font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer"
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
                {tab === 'Unread' ? `Unread (${unreadCount})` : tab}
              </button>
            );
          })}
        </div>

        {/* Outlook Messages List */}
        <div className="space-y-3">
          {filteredMessages.length === 0 ? (
            <div
              className="rounded-[18px] p-6 text-center space-y-1.5"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <CheckCircle2 className="w-8 h-8 text-[var(--status-text)] mx-auto" />
              <p className="text-[15px] font-sans font-bold text-[var(--text-primary)]">
                All caught up!
              </p>
              <p className="text-[12.5px] font-sans text-[var(--text-secondary)]">
                No messages in this filter.
              </p>
            </div>
          ) : (
            filteredMessages.map((msg, idx) => {
              const isAccent = idx % 2 === 1;
              const isExpanded = expandedId === msg.id;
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
                    onClick={() => handleToggleMessage(msg)}
                    className="w-full text-left p-4 flex items-start gap-3 cursor-pointer"
                  >
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-sans font-bold shrink-0 mt-0.5"
                      style={{
                        backgroundColor: msg.unread
                          ? 'var(--btn-primary-bg)'
                          : 'var(--bg-subcard)',
                        color: msg.unread
                          ? 'var(--btn-primary-text)'
                          : 'var(--text-accent)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      {msg.sender
                        .split(' ')
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join('')
                        .toUpperCase()}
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
                            {msg.sender}
                          </span>
                        </div>
                        <span className="text-[10.5px] font-sans text-[var(--text-secondary)] shrink-0 tabular-nums">
                          {msg.time}
                        </span>
                      </div>

                      <h2 className="mt-0.5 text-[13px] font-sans font-bold text-[var(--text-accent)] leading-snug">
                        {msg.subject}
                      </h2>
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
                      className="px-4 pb-4 pt-2.5 space-y-2.5"
                      style={{ borderTop: '1px solid var(--border-color)' }}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-sans text-[var(--text-secondary)]">
                        <span className="truncate">From: {msg.senderEmail}</span>
                        <span
                          className="px-2 py-0.5 rounded-[6px] text-[10px] font-semibold shrink-0"
                          style={{
                            backgroundColor: 'var(--bg-subcard)',
                            color: 'var(--text-accent)',
                          }}
                        >
                          {msg.category}
                        </span>
                      </div>
                      <p className="text-[12px] font-sans text-[var(--text-primary)] leading-relaxed">
                        {msg.body}
                      </p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
