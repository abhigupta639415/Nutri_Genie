import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../api';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui';
import AuthLayout from '../components/AuthLayout';

const RESEND_COOLDOWN_SECONDS = 60;

const VerifyEmail = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { verifyOtp, sendOtp, verifyEmail, resendVerificationCode } = useAuth();

  const emailFromState = location.state?.email || '';
  const initialEmailSent = location.state?.emailSent !== false;
  const initialEmailError = location.state?.emailError || '';

  const [email, setEmail] = useState(emailFromState);
  const [code, setCode] = useState('');
  const [error, setError] = useState(
    !initialEmailSent
      ? initialEmailError || 'Verification email could not be sent. Please click Resend OTP below.'
      : ''
  );
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (location.state?.email) {
      setEmail(location.state.email);
    }
    if (location.state?.emailSent === false) {
      setError(
        location.state.emailError ||
          'Verification email could not be sent. Please click Resend OTP below.'
      );
      setCooldown(0);
    }
  }, [location.state]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Please provide your email address.');
      return;
    }
    if (code.length !== 6) {
      setError('Please enter the full 6-digit OTP code sent to your email.');
      return;
    }

    setError('');
    setInfo('');
    setLoading(true);

    try {
      const verifyFn = verifyOtp || verifyEmail;
      await verifyFn(email, code);
      navigate('/dashboard');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Verification failed. Please check the 6-digit code.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      setError('Please enter your email address first.');
      return;
    }
    setError('');
    setInfo('');
    setResending(true);

    try {
      const sendFn = sendOtp || resendVerificationCode;
      const res = await sendFn(email);
      setInfo(res?.message || 'A fresh 6-digit OTP code has been sent to your email.');
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      if (err.response?.status === 429) {
        const wait = err.response.data?.waitSeconds || RESEND_COOLDOWN_SECONDS;
        setCooldown(wait);
        setError(err.response.data?.message || `Please wait ${wait} seconds before requesting a new OTP.`);
      } else {
        setError(getApiErrorMessage(err, 'Could not send OTP. Please try again later.'));
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      title="Check your email"
      panelText="One code, then lunch."
      form={
        <>
          {/* Feedback banners */}
          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1, x: [-8, 8, -6, 6, -3, 3, 0] }}
              transition={{ duration: 0.4 }}
              className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start text-left gap-3"
            >
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-rose-700 dark:text-rose-300 leading-snug">
                {error}
              </p>
            </motion.div>
          )}

          {info && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start text-left gap-3"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300 leading-snug">
                {info}
              </p>
            </motion.div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {!emailFromState && (
              <div className="text-left">
                <label className="block text-sm font-semibold text-ink mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="your@email.com"
                  className="w-full px-4 py-3 text-sm rounded-xl bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 font-medium"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-ink mb-2">
                6-digit code
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                required
                autoFocus
                placeholder="••••••"
                className="w-full px-4 py-4 text-center text-3xl font-black tracking-[0.4em] sm:tracking-[0.5em] rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 shadow-inner"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={loading || code.length !== 6}
              isLoading={loading}
              rightIcon={ArrowRight}
              className="w-full justify-center text-sm font-bold"
            >
              Verify and log in
            </Button>
          </form>

          {/* Resend Actions */}
          <div className="mt-8 pt-6 border-t border-slate-200/80 dark:border-white/10 space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Didn't receive the verification email?{' '}
            </p>
            <Button
              type="button"
              variant={!initialEmailSent ? 'primary' : 'outline'}
              size="md"
              onClick={handleResend}
              disabled={resending || cooldown > 0}
              isLoading={resending}
              className="w-full justify-center text-sm font-bold"
            >
              {cooldown > 0
                ? `Resend OTP in ${cooldown}s`
                : resending
                ? 'Sending OTP...'
                : 'Resend OTP'}
            </Button>

            <div>
              <Link
                to="/login"
                className="text-xs font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                Back to log in
              </Link>
            </div>
          </div>
        </>
      }
    >
      Enter the 6-digit code sent to{' '}
      {emailFromState ? (
        <span className="font-semibold text-ink break-all">
          {emailFromState}
        </span>
      ) : (
        'your inbox'
      )}
    </AuthLayout>
  );
};

export default VerifyEmail;
