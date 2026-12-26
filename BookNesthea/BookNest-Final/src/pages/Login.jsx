import React, { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { BookOpen, Eye, EyeOff } from "lucide-react";
import { api, saveSession } from "../lib/api";

function Login() {
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState(location.state?.email || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.message || "");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Please enter your email address and password.");
      return;
    }

    setBusy(true);
    try {
      const result = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      saveSession(result);

      navigate(
        result.user.role === "Administrator"
          ? "/dashboard"
          : "/user-dashboard",
        { replace: true }
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">

      {/* LEFT SIDE - WELCOME DESIGN */}
      <div className="auth-art">
        <span className="auth-kicker">
          WELCOME TO BOOKNEST
        </span>

        <h1>
          Every book
          <br />
          opens a new
          <br />
          <em>world.</em>
        </h1>

        <p>
          Read, discover and grow — one page at a time.
        </p>

        <div className="auth-art-books">
          📚 ✨ 📖
        </div>
      </div>

      {/* RIGHT SIDE - LOGIN FORM */}
      <div className="login-container">
        <div className="login-card">

          <BookOpen size={45} />

          <h2>BookNest Login</h2>
          <p>Sign in with your email and password</p>

          {notice && <div className="auth-alert success">{notice}</div>}
          {error && <div className="auth-alert error">{error}</div>}

          <form onSubmit={handleLogin}>

            {/* EMAIL */}
            <input
              type="email"
              placeholder="Enter Email ID"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />

            {/* PASSWORD */}
            <div className="password-box">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff size={20} />
                ) : (
                  <Eye size={20} />
                )}
              </button>
            </div>

            {/* FORGOT PASSWORD */}
            <div className="forgot-password-row">
              <Link
                to="/forgot-password"
                state={{ email: email.trim() }}
              >
                Forgot Password?
              </Link>
            </div>

            {/* LOGIN BUTTON */}
            <button type="submit" disabled={busy}>
              {busy ? "Logging in..." : "Login"}
            </button>

          </form>

          {/* SIGNUP */}
          <p className="signup-footer">
            Don't have an account?{" "}
            <Link to="/signup">Sign Up</Link>
          </p>

        </div>
      </div>

    </div>
  );
}

export default Login;