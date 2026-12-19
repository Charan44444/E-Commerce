import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../api";
import "./AdminUsers.css";

// Inline grey silhouette, so no external placeholder service is needed.
const DEFAULT_AVATAR =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50"><rect width="50" height="50" fill="#e0e0e0"/><circle cx="25" cy="19" r="9" fill="#9e9e9e"/><path d="M8 46c2-10 9-15 17-15s15 5 17 15z" fill="#9e9e9e"/></svg>'
  );

const AdminUsers = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [editingUser, setEditingUser] = useState(null);
  const [formError, setFormError] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    mobile: "",
  });

  const fetchUsers = async () => {
    try {
      setUsers(await api("/api/users", { auth: "admin" }));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      await api(`/api/users/${id}`, { method: "DELETE", auth: "admin" });
    } catch (err) {
      setError(err.message);
    }
    fetchUsers();
  };

  const handleEditClick = (user) => {
    setEditingUser(user._id);
    setFormError("");
    setFormData({
      name: user.name,
      email: user.email,
      password: "", // blank = keep current password
      mobile: user.mobile,
    });
  };

  const handleUpdate = async () => {
    try {
      await api(`/api/users/${editingUser}`, { method: "PUT", auth: "admin", body: formData });
      setEditingUser(null);
      fetchUsers();
    } catch (err) {
      setFormError(err.message);
    }
  };

  return (
    <div className="admin-users">
      <button onClick={() => navigate("/admin/dashboard")}>← Dashboard</button>
      <h2>All Users</h2>
      {error && <p className="admin-error">{error}</p>}
      <table>
        <thead>
          <tr>
            <th>Profile</th>
            <th>Name</th>
            <th>Email</th>
            <th>Mobile</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u._id}>
              <td>
                <img
                  src={u.profile || DEFAULT_AVATAR}
                  alt="profile"
                  className="profile-img"
                />
              </td>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td>{u.mobile}</td>
              <td>
                <button onClick={() => handleEditClick(u)}>Edit</button>
                <button onClick={() => handleDelete(u._id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {editingUser && (
        <div className="modal">
          <div className="modal-content">
            <h3>Edit User</h3>
            {formError && <p className="admin-error">{formError}</p>}
            <input
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              placeholder="Name"
            />
            <input
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              placeholder="Email"
            />
            <input
              type="password"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              placeholder="New password (leave blank to keep)"
              autoComplete="new-password"
            />
            <input
              type="text"
              value={formData.mobile}
              onChange={(e) =>
                setFormData({ ...formData, mobile: e.target.value })
              }
              placeholder="Mobile"
            />
            <div className="modal-buttons">
              <button onClick={handleUpdate}>Update</button>
              <button onClick={() => setEditingUser(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
