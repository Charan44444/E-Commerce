import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminSignup.css";

const AdminSignup = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    profile: null,
  });
  const navigate = useNavigate();
  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    if (e.target.name === "profile") {
      setFormData({ ...formData, profile: e.target.files[0] });
    } else {
      setFormData({ ...formData, [e.target.name]: e.target.value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    
    const data = new FormData();
    data.append("name", formData.name);
    data.append("email", formData.email);
    data.append("password", formData.password);
    data.append("profile", formData.profile);

    try {
      const res = await fetch("http://localhost:5000/api/admins", {
        method: "POST",
        body: data,
      });

      if (res.ok) {
        setMessage("✅ Account created successfully!");
        setTimeout(() => navigate("/admin/login"), 1500);
      } else {
        const err = await res.json();
        setMessage(err.message || "❌ Failed to create account");
      }
    } catch (err) {
      console.error("Signup error:", err);
      setMessage("❌ Error creating admin account");
    }
  };

  return (
    <div className="admin-signup-form">
      <h2>Create Admin Account</h2>
      {message && <p style={{ color: "green", textAlign: "center" }}>{message}</p>}
      <form onSubmit={handleSubmit} encType="multipart/form-data">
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
          placeholder="Create Password"
          value={formData.password}
          onChange={handleChange}
          required
        />
        <input
          type="file"
          name="profile"
          accept="image/*"
          onChange={handleChange}
          required
        />
        <button type="submit">Create Account</button>
      </form>
    </div>
  );
};

export default AdminSignup;
