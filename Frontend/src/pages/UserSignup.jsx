import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api, readImageFile } from "../api";
import "./UserLogin.css"; // Reusing same styles

const UserSignup = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    profile: "",
    mobile: ""
  });

  const [message, setMessage] = useState({ text: "", ok: false });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = async (e) => {
    const { name, value, files } = e.target;
    if (name === "profile") {
      try {
        const profile = await readImageFile(files?.[0]);
        setForm((prevForm) => ({ ...prevForm, profile }));
      } catch (err) {
        e.target.value = "";
        setMessage({ text: err.message, ok: false });
      }
    } else {
      setForm((prevForm) => ({ ...prevForm, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) {
      setMessage({ text: "Password must be at least 6 characters", ok: false });
      return;
    }
    setMessage({ text: "", ok: false });
    setLoading(true);

    try {
      await api("/api/users/signup", { method: "POST", body: form });
      setMessage({ text: "Account created successfully! Redirecting to login...", ok: true });
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      setMessage({ text: err.message, ok: false });
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <form className="login-box" onSubmit={handleSubmit}>
        <h2>Create Account</h2>
        <input type="text" name="name" placeholder="Name" onChange={handleChange} required />
        <input type="email" name="email" placeholder="Email" onChange={handleChange} required />
        <input type="password" name="password" placeholder="Password (min 6 characters)" minLength={6} onChange={handleChange} required />
        <input type="file" name="profile" accept="image/*" onChange={handleChange} />
        <input type="tel" name="mobile" placeholder="Phone Number" onChange={handleChange} required />
        {message.text && (
          <div className={`message ${message.ok ? "success" : "error"}`}>
            {message.text}
          </div>
        )}
        <button type="submit" disabled={loading}>{loading ? "Creating..." : "Register"}</button>
        <p className="signup-link">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
};

export default UserSignup;
