import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  BookOpen,
  User,
  Mail,
  Phone,
  MapPin,
  Lock,
  Eye,
  EyeOff
} from "lucide-react";
import { api } from "../lib/api";

function Signup() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    password: "",
    confirmPassword: ""
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    if (formData.password.length < 8) {
      return alert("Password must contain at least 8 characters");
    }
    if (formData.password !== formData.confirmPassword) {
      return alert("Passwords do not match");
    }

    try {
      await api('/auth/signup', {method:'POST', body:JSON.stringify({
        name:formData.name, email:formData.email, phone:formData.phone,
        location:formData.location, password:formData.password
      })});
      alert("Registration successful! Please login.");
      navigate("/login");
    } catch (error) { alert(error.message); }
  };

  return (
    <div className="auth-shell signup-shell">
      <div className="auth-art"><span className="auth-kicker">YOUR NEXT CHAPTER STARTS HERE</span><h1>Find your<br/>next favourite<br/><em>story.</em></h1><p>A little corner for curious minds and endless possibilities.</p><div className="auth-art-books">📚 ✨ 📖</div></div>
      <div className="login-container">

      <div className="login-card signup-card">

        <BookOpen size={45} />

        <h2>Create Account</h2>
        <p>Join BookNest Library</p>

        <form onSubmit={handleSignup}>

          <div className="signup-input">
            <User size={18} />
            <input
              type="text"
              name="name"
              placeholder="Full Name"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="signup-input">
            <Mail size={18} />
            <input
              type="email"
              name="email"
              placeholder="Email Address"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="signup-input">
            <Phone size={18} />
            <input
              type="tel"
              name="phone"
              placeholder="Phone Number"
              value={formData.phone}
              onChange={handleChange}
              pattern="[0-9]{10}"
              title="Enter a valid 10-digit phone number"
              required
            />
          </div>

          <div className="signup-input">
            <MapPin size={18} />
            <input
              type="text"
              name="location"
              placeholder="Location (Optional)"
              value={formData.location}
              onChange={handleChange}
            />
          </div>

          <div className="password-box signup-password">
            <Lock size={18} />

            <input
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Create Password"
              value={formData.password}
              onChange={handleChange}
              minLength={8}
              required
            />

            <span onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </span>
          </div>

          <div className="password-box signup-password">
            <Lock size={18} />

            <input
              type={showConfirmPassword ? "text" : "password"}
              name="confirmPassword"
              placeholder="Confirm Password"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
            />

            <span onClick={() =>
              setShowConfirmPassword(!showConfirmPassword)
            }>
              {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </span>
          </div>

          <button type="submit">
            Create Account
          </button>

        </form>

        <p className="signup-footer">
          Already have an account?{" "}
          <Link to="/login">Login</Link>
        </p>

      </div>
      </div>
    </div>
  );
}

export default Signup;