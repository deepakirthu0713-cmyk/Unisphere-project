import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  GraduationCap,
  ShieldCheck,
  Users,
  AlertCircle,
  ArrowRight
} from 'lucide-react';
import { UserRole } from '../types';

export const LoginView: React.FC = () => {
  const { loginWithGoogle, authError, clearAuthError } = useApp();
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    clearAuthError();
    setLoading(true);
    const result = await loginWithGoogle(selectedRole);
    setLoading(false);
    if (!result.ok && result.error) {
      setErrorMessage(result.error);
    }
  };

  const displayError = errorMessage || authError || '';

  return (
    <div className="min-h-screen bg-[#F7F5FC] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-violet-700 text-white shadow-sm">
            <GraduationCap className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#1E1B2E] tracking-tight">
            UniSphere
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Apex Institute of Technology · Academic Portal
          </p>
        </div>

        {/* Sign-In Card */}
        <div className="bg-white rounded-2xl border border-[#E8E3F4] shadow-xs p-5 sm:p-7 space-y-5">
          {/* Two-Role Selector: Student or Faculty */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600">
              Select Account Portal
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F3EFFB] rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setSelectedRole('student');
                  setErrorMessage('');
                  clearAuthError();
                }}
                className={`py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors min-h-[42px] ${
                  selectedRole === 'student'
                    ? 'bg-white text-violet-700 shadow-xs'
                    : 'text-slate-600 hover:text-[#1E1B2E]'
                }`}
              >
                <GraduationCap className="w-4 h-4 shrink-0" />
                <span>Student Login</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedRole('faculty');
                  setErrorMessage('');
                  clearAuthError();
                }}
                className={`py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors min-h-[42px] ${
                  selectedRole === 'faculty'
                    ? 'bg-white text-violet-700 shadow-xs'
                    : 'text-slate-600 hover:text-[#1E1B2E]'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>Faculty Login</span>
              </button>
            </div>
          </div>

          {/* Workspace Profile Preview */}
          <div className="py-3 px-3.5 rounded-xl bg-[#FAF8FE] border border-[#EDE8FA] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
              {selectedRole === 'student' ? (
                <GraduationCap className="w-5 h-5" />
              ) : (
                <Users className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#1E1B2E] truncate">
                {selectedRole === 'student'
                  ? 'Student Academic Portal'
                  : 'Faculty Management Console'}
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                {selectedRole === 'student'
                  ? 'Grades, attendance, assignments, notes & messages'
                  : 'Attendance upload, marks entry, assignments & circulars'}
              </div>
            </div>
          </div>

          {displayError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          {/* Google Sign-In Action */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors min-h-[44px] disabled:opacity-60"
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                    />
                  </svg>
                  <span>
                    Continue with Google as {selectedRole === 'student' ? 'Student' : 'Faculty'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-violet-600 shrink-0" />
              <span>Secured by Firebase Authentication & Cloud Firestore</span>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400">
          Dedicated login portals for Students and Faculty members
        </p>
      </div>
    </div>
  );
};
