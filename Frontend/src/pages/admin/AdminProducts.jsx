import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api, readImageFile } from "../../api";
import "./AdminProducts.css";

const EMPTY_PRODUCT = { name: "", description: "", image: "", category: "", inStock: true, price: "" };

const AdminProducts = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null); // null = adding a new product
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api("/api/products")
      .then(setProducts)
      .catch((err) => setError(err.message));
  }, []);

  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))];

  const openAddForm = () => {
    setEditingId(null);
    setForm(EMPTY_PRODUCT);
    setShowForm(true);
    setError("");
  };

  const openEditForm = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name || "",
      description: p.description || "",
      image: p.image || "",
      category: p.category || "",
      inStock: p.inStock !== false,
      price: p.price ?? "",
    });
    setShowForm(true);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_PRODUCT);
  };

  const handleInputChange = async (e) => {
    const { name, value, type, checked, files } = e.target;
    if (type === "file") {
      try {
        const image = await readImageFile(files?.[0]);
        setForm((prev) => ({ ...prev, image }));
      } catch (err) {
        e.target.value = "";
        setError(err.message);
      }
    } else if (type === "checkbox") {
      setForm((prev) => ({ ...prev, [name]: checked }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    const body = { ...form, price: Number(form.price) };
    try {
      if (editingId) {
        const updated = await api(`/api/products/${editingId}`, { method: "PUT", auth: "admin", body });
        setProducts((prev) => prev.map((p) => (p._id === editingId ? updated : p)));
      } else {
        const created = await api("/api/products", { method: "POST", auth: "admin", body });
        setProducts((prev) => [...prev, created]);
      }
      closeForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? Past orders keep their copy of it.`)) return;
    try {
      await api(`/api/products/${p._id}`, { method: "DELETE", auth: "admin" });
      setProducts((prev) => prev.filter((x) => x._id !== p._id));
      if (editingId === p._id) closeForm();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="admin-products">
      <button onClick={() => navigate("/admin/dashboard")}>← Dashboard</button>
      <h2>Products</h2>
      <button onClick={showForm ? closeForm : openAddForm}>{showForm ? "Cancel" : "Add Product"}</button>

      {error && <p className="admin-error">{error}</p>}

      {showForm && (
        <form className="product-form" onSubmit={handleSubmit}>
          <h3>{editingId ? "Edit product" : "New product"}</h3>
          <input type="text" name="name" placeholder="Product Name" value={form.name} onChange={handleInputChange} required />
          <input type="text" name="description" placeholder="Description" value={form.description} onChange={handleInputChange} required />
          <input type="text" name="category" placeholder="Category (e.g. Fruits)" list="category-options" value={form.category} onChange={handleInputChange} />
          <datalist id="category-options">
            {categories.map((c) => <option key={c} value={c} />)}
          </datalist>
          {form.image && <img src={form.image} alt="Current" height="60" />}
          <input type="file" name="image" accept="image/*" onChange={handleInputChange} />
          <label>
            In Stock:
            <input type="checkbox" name="inStock" checked={form.inStock} onChange={handleInputChange} />
          </label>
          <input type="number" name="price" placeholder="Price" min="0" step="0.01" value={form.price} onChange={handleInputChange} required />
          <button type="submit" disabled={saving}>{saving ? "Saving..." : editingId ? "Save changes" : "Add product"}</button>
        </form>
      )}

      <table>
        <thead>
          <tr>
            <th>Image</th><th>Name</th><th>Category</th><th>Description</th><th>Stock</th><th>Price</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map(p => (
            <tr key={p._id}>
              <td>{p.image ? <img src={p.image} alt={p.name} height="50" /> : "—"}</td>
              <td>{p.name}</td>
              <td>{p.category}</td>
              <td>{p.description}</td>
              <td>{p.inStock === false ? "No" : "Yes"}</td>
              <td>₹{p.price}</td>
              <td className="row-actions">
                <button onClick={() => openEditForm(p)}>Edit</button>
                <button className="danger" onClick={() => handleDelete(p)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AdminProducts;
