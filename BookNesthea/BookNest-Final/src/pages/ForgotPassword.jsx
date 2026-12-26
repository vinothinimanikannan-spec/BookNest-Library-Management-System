import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Eye, EyeOff } from 'lucide-react';
import { api } from '../lib/api';

export default function ForgotPassword() {
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState(location.state?.email || '');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [stage, setStage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const requestOtp = async (targetEmail) => {
    setError('');
    setMessage('');
    setBusy(true);

    try {
      const r = await api('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: targetEmail }),
      });

      setMessage(
        `${r.message || 'If the account exists, an OTP has been sent.'} Check your inbox and Spam folder.`
      );
      setStage(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const send = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your registered Gmail address.');
      return;
    }
    setEmail(trimmedEmail);
    await requestOtp(trimmedEmail);
  };

  const resendOtp = async () => {
    if (busy || !email.trim()) return;
    setOtp('');
    await requestOtp(email.trim());
  };

  const reset = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    const cleanOtp = otp.trim();
    if (!/^[0-9]{6}$/.test(cleanOtp)) {
      setError('Please enter a valid 6-digit OTP.');
      return;
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);

    try {
      const r = await api('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          otp: cleanOtp,
          password,
        }),
      });

      navigate('/login', {
        replace: true,
        state: {
          email: email.trim(),
          message: r.message || 'Password updated. Please login.',
        },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-art">
        <span className="auth-kicker">
          ACCOUNT RECOVERY
        </span>

        <h1>
          Locked out?
          <br />
          We've got
          <br />
          <em>you covered.</em>
        </h1>

        <p>
          Verify your registered Gmail with a one-time password to set a new password safely.
        </p>

        <div className="auth-art-books">
          📚 ✨ 📖
        </div>
      </div>

      <div className="login-container">
        <div className="login-card">
          <BookOpen size={42} />
          <h2>Reset Password</h2>

          <p>
            {stage === 1
              ? 'Enter your registered Gmail to receive a 6-digit OTP'
              : `Enter the 6-digit OTP sent to ${email} and choose a new password`}
          </p>

          {message && <div className="auth-alert success">{message}</div>}
          {error && <div className="auth-alert error">{error}</div>}

          {stage === 1 ? (
            <form onSubmit={send}>
              <input
                type="email"
                placeholder="Registered Gmail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
              <button type="submit" disabled={busy}>
                {busy ? 'Sending OTP...' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={reset}>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength="6"
                placeholder="6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                autoComplete="one-time-code"
                required
              />

              <div className="password-box">
                <input
                  type={showPassword ? 'text' : 'password'}
                  minLength="8"
                  placeholder="New Password (min 8 characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              <div className="password-box">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  minLength="8"
                  placeholder="Confirm New Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              <button type="submit" disabled={busy}>
                {busy ? 'Updating...' : 'Reset Password'}
              </button>

              <div className="auth-inline-actions">
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => {
                    setStage(1);
                    setOtp('');
                    setError('');
                    setMessage('');
                  }}
                  disabled={busy}
                >
                  Change email
                </button>
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={resendOtp}
                  disabled={busy}
                >
                  Resend OTP
                </button>
              </div>
            </form>
          )}

          <p className="signup-footer">
            <Link to="/login">Back to Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
}