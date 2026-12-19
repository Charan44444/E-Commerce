import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, getToken, readImageFile } from "../../api";
import "./AdminSignup.css";

const AdminSignup = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    profile: "",
  });
  const navigate = useNavigate();
  const [message, setMessage] = useState({ text: "", ok: false });
  const [loading, setLoading] = useState(false);
  const loggedInAsAdmin = Boolean(getToken("admin"));

  const handleChange = async (e) => {
    if (e.target.name === "profile") {
      try {
        const profile = await readImageFile(e.target.files?.[0]);
        setFormData((prev) => ({ ...prev, profile }));
      } catch (err) {
        e.target.value = "";
        setMessage({ text: err.message, ok: false });
      }
    } else {
      const { name, value } = e.target;
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password.length < 6) {
      setMessage({ text: "Password must be at least 6 characters", ok: false });
      return;
    }
    setLoading(true);
    setMessage({ text: "", ok: false });

    try {
      // Sends the admin token when present: needed for every admin after the first.
      await api("/api/admins/register", { method: "POST", body: formData, auth: "admin" });
      setMessage({ text: "✅ Account created successfully!", ok: true });
      setTimeout(() => navigate(loggedInAsAdmin ? "/admin/dashboard" : "/admin/login"), 1500);
    } catch (err) {
      setMessage({ text: `❌ ${err.message}`, ok: false });
      setLoading(false);
    }
  };

  return (
    <div className="admin-signup-form">
      <h2>Create Admin Account</h2>
      {message.text && (
        <p style={{ color: message.ok ? "green" : "#b00020", textAlign: "center" }}>{message.text}</p>
      )}
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          name="name"
          placeholder="Full Name"
          value={formData.name}
          onChange={handleChange}
          required
        />
        <input
          type="email"
          name="email"
          placeholder="Email Address"
          value={formData.email}
          onChange={handleChange}
          required
        />
        <input
          type="password"
          name="password"
          placeholder="Create Password (min 6 characters)"
          value={formData.password}
          onChange={handleChange}
          minLength={6}
          required
        />
        <input
          type="file"
          name="profile"
          accept="image/*"
          onChange={handleChange}
        />
        <button type="submit" disabled={loading}>{loading ? "Creating..." : "Create Account"}</button>
      </form>
    </div>
  );
};

export default AdminSignup;
