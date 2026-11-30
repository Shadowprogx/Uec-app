import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Eye, EyeOff, Lock, User } from 'lucide-react';
import uecDomeClean from '../assets/images/uec_dome_clean_1794724375967.jpg';
import { isTaId } from '../data/taData';
import { resolveDoctorId } from '../data/doctorData';
import { isCafeteriaStaffLogin } from '../data/cafeteriaStaffData';

interface LoginScreenProps {
  onLogin: (payload?: { universityId?: string; role?: string }) => void;
}

const ROLES = ['Student', 'Professor', 'Teaching Assistant', 'Cafeteria'] as const;
type RoleOption = (typeof ROLES)[number];

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [role, setRole] = useState<RoleOption | ''>('');
  const [roleOpen, setRoleOpen] = useState(false);
  const [universityId, setUniversityId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setRoleOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedId = universityId.trim();
    if (!cleanedId || !password) {
      setLoginError('Please enter your University ID and Password.');
      return;
    }

    if (isCafeteriaStaffLogin(cleanedId, role)) {
      if (cleanedId === '477' && password !== 'c2') {
        setLoginError('Invalid University ID or Password.');
        return;
      }
      setLoginError(null);
      onLogin({
        universityId: cleanedId,
        role: 'Cafeteria',
      });
      return;
    }

    if (role === 'Professor') {
      const doctorMatch = resolveDoctorId(cleanedId, 'Professor');
      if (cleanedId === '477' && password !== 'c2') {
        setLoginError('Invalid University ID or Password.');
        return;
      }
      if (doctorMatch) {
        setLoginError(null);
        onLogin({
          universityId: doctorMatch,
          role: 'Professor',
        });
        return;
      }
    }

    const directDoctorId = resolveDoctorId(cleanedId);
    if (directDoctorId) {
      setLoginError(null);
      onLogin({
        universityId: directDoctorId,
        role: 'Professor',
      });
      return;
    }

    if (isTaId(cleanedId)) {
      setLoginError(null);
      onLogin({
        universityId: cleanedId,
        role: 'Teaching Assistant',
      });
      return;
    }

    if (cleanedId !== '477' || password !== 'c2') {
      setLoginError('Invalid University ID or Password.');
      return;
    }

    setLoginError(null);
    onLogin({
      universityId: '477',
      role: role || 'Student',
    });
  };

  return (
    <div
      className="relative flex flex-col justify-between w-full min-h-screen min-h-dvh overflow-hidden select-none"
      style={{
        background: 'linear-gradient(180deg, #0E1B54 0%, #1D1F60 48%, #3B196C 100%)',
      }}
    >
      {/* Seamlessly Blended Ribbed Golden-Bronze Dome Backdrop */}
      <div
        className="absolute inset-x-0 top-[138px] flex justify-center pointer-events-none"
        style={{
          maskImage:
            'radial-gradient(ellipse 72% 66% at 50% 48%, rgba(0,0,0,1) 28%, rgba(0,0,0,0.68) 54%, rgba(0,0,0,0) 86%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 72% 66% at 50% 48%, rgba(0,0,0,1) 28%, rgba(0,0,0,0.68) 54%, rgba(0,0,0,0) 86%)',
        }}
        aria-hidden="true"
      >
        <div
          style={{
            maskImage:
              'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.92) 14%, rgba(0,0,0,1) 52%, rgba(0,0,0,0) 86%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.92) 14%, rgba(0,0,0,1) 52%, rgba(0,0,0,0) 86%)',
          }}
        >
          <img
            src={uecDomeClean}
            alt=""
            referrerPolicy="no-referrer"
            className="w-[460px] max-w-none h-[460px] object-contain opacity-[0.62] brightness-[0.76] contrast-[1.36] saturate-[0.9] mix-blend-lighten"
          />
        </div>
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 flex flex-col items-center px-7 pt-[68px] pb-4 w-full flex-1">
        {/* Official UEC Logo */}
        <img
          src="/assets/aistudio/uec_logo_official_d32b3238.png"
          alt="University of East Capital"
          referrerPolicy="no-referrer"
          className="w-[188px] h-auto object-contain select-none pointer-events-none"
        />

        {/* Glassmorphic Login Form */}
        <form onSubmit={handleSubmit} className="w-full mt-[108px] space-y-[14px]">
          {/* 1. Select Your Role Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setRoleOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={roleOpen}
              className="w-full h-[48px] rounded-[10px] px-4 flex items-center justify-between text-white text-[13.5px] font-sans transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DFD0B8]"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.28)',
                backdropFilter: 'blur(5px)',
              }}
            >
              <span className="flex items-center gap-3 min-w-0">
                <User className="w-[17px] h-[17px] text-white/85 shrink-0" strokeWidth={1.65} />
                <span className={`truncate ${role ? 'text-white' : 'text-white/90'}`}>
                  {role || 'Select your role'}
                </span>
              </span>
              <ChevronDown
                className={`w-[17px] h-[17px] text-white/85 shrink-0 transition-transform duration-150 ${
                  roleOpen ? 'rotate-180' : ''
                }`}
                strokeWidth={1.75}
              />
            </button>

            {roleOpen && (
              <ul
                role="listbox"
                aria-label="Select your role"
                className="absolute left-0 right-0 mt-1.5 rounded-[10px] py-1 z-30 shadow-xl overflow-hidden"
                style={{
                  backgroundColor: 'rgba(24, 27, 74, 0.96)',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  backdropFilter: 'blur(16px)',
                }}
              >
                {ROLES.map((option) => {
                  const isSelected = option === role;
                  return (
                    <li key={option}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setRole(option);
                          setRoleOpen(false);
                        }}
                        className={`w-full px-4 py-2.5 text-left text-[14px] font-sans transition-colors flex items-center justify-between cursor-pointer ${
                          isSelected
                            ? 'bg-white/15 text-[#FCF2C0] font-semibold'
                            : 'text-white/90 hover:bg-white/10'
                        }`}
                      >
                        <span>{option}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* 2. University ID (Numbers Only) */}
          <div
            className="w-full h-[48px] rounded-[10px] px-4 flex items-center gap-3 focus-within:ring-2 focus-within:ring-[#DFD0B8]"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              backdropFilter: 'blur(5px)',
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-[17px] h-[17px] text-white/85 shrink-0"
              aria-hidden="true"
            >
              <rect x="3" y="6.5" width="18" height="12.5" rx="2" stroke="currentColor" strokeWidth="1.65" />
              <path
                d="M9 6.5V5A1.5 1.5 0 0 1 10.5 3.5h3A1.5 1.5 0 0 1 15 5v1.5"
                stroke="currentColor"
                strokeWidth="1.65"
              />
              <circle cx="8.5" cy="11.8" r="1.45" stroke="currentColor" strokeWidth="1.45" />
              <path
                d="M6.2 15.6c.48-1.05 1.35-1.55 2.3-1.55s1.82.5 2.3 1.55"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinecap="round"
              />
              <line x1="13.5" y1="11.3" x2="17.5" y2="11.3" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
              <line x1="13.5" y1="14.6" x2="17.5" y2="14.6" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={universityId}
              onChange={(e) => {
                setUniversityId(e.target.value.replace(/\D/g, ''));
                setLoginError(null);
              }}
              placeholder="University ID (Numbers Only)"
              aria-label="University ID (Numbers Only)"
              className="w-full bg-transparent text-white placeholder-white/85 text-[13.5px] font-sans focus:outline-none tabular-nums"
            />
          </div>

          {/* 3. Password Input */}
          <div
            className="w-full h-[48px] rounded-[10px] pl-4 pr-1.5 flex items-center gap-3 focus-within:ring-2 focus-within:ring-[#DFD0B8]"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              backdropFilter: 'blur(5px)',
            }}
          >
            <Lock className="w-[17px] h-[17px] text-white/85 shrink-0" strokeWidth={1.65} />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setLoginError(null);
              }}
              placeholder="Password"
              aria-label="Password"
              className="w-full bg-transparent text-white placeholder-white/85 text-[13.5px] font-sans focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-white/85 hover:text-white transition-colors rounded-lg cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DFD0B8]"
            >
              {showPassword ? (
                <Eye className="w-[18px] h-[18px]" strokeWidth={1.65} />
              ) : (
                <EyeOff className="w-[18px] h-[18px]" strokeWidth={1.65} />
              )}
            </button>
          </div>

          {loginError && (
            <div
              role="alert"
              className="px-3.5 py-2 rounded-[10px] bg-rose-500/20 border border-rose-300/45 text-rose-100 text-[12.5px] font-sans font-medium text-center backdrop-blur-md"
            >
              {loginError}
            </div>
          )}

          {/* Primary Login Button */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full h-[46px] rounded-[10px] bg-[#FAEEBE] text-[#1A1B38] font-sans font-semibold text-[13.5px] shadow-[0_6px_18px_rgba(0,0,0,0.22)] hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Login
            </button>
          </div>

          {/* Secondary Outlined Button */}
          <button
            type="button"
            onClick={() =>
              setNotice('New student accounts are issued at UEC Admissions & IT Registration.')
            }
            className="w-full h-[46px] rounded-[10px] text-white font-sans font-medium text-[13px] hover:bg-white/10 active:scale-[0.985] transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DFD0B8]"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid rgba(255, 255, 255, 0.42)',
            }}
          >
            New student? Create Account
          </button>
        </form>

        {notice && (
          <div
            role="status"
            onClick={() => setNotice(null)}
            className="mt-3 px-3.5 py-2 rounded-lg bg-white/15 border border-white/25 text-white/95 text-[12px] text-center cursor-pointer backdrop-blur-md"
          >
            {notice}
          </div>
        )}

        {/* Muted Tagline Below Buttons */}
        <p className="mt-6 text-[11px] font-sans text-white/75 text-center">
          Your Campus in Your Pocket
        </p>
      </div>

      {/* Bottom Right Sweeping Wave Decoration */}
      <div className="relative w-full pointer-events-none mt-auto pb-5">
        <svg
          viewBox="0 0 430 68"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto block"
          preserveAspectRatio="none"
        >
          <path
            d="M 0 38 C 125 58, 250 42, 360 12 C 390 4, 412 1, 430 0 L 430 34 C 350 38, 250 56, 125 60 C 70 62, 28 56, 0 48 Z"
            fill="#8E84C2"
            fillOpacity="0.16"
          />
          <path
            d="M 168 48 C 258 36, 344 20, 430 14 L 430 33 C 346 34, 256 42, 168 48 Z"
            fill="#DCD0BA"
          />
        </svg>
      </div>
    </div>
  );
}
