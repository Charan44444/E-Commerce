import React, { useState, useEffect } from "react";
import "./AdminProducts.css";

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: "",
    description: "",
    image: "",
    inStock: true,
    price: "",
  });

  useEffect(() => {
    fetch("http://localhost:5000/api/products")
      .then(res => res.json())
      .then(data => setProducts(data))
      .catch(err => console.error("Error fetching products:", err));
  }, []);

  const handleInputChange = (e) => {
    const { name, value, type, checked, files } = e.target;
    if (type === "file") {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewProduct(prev => ({ ...prev, image: reader.result }));
      };
      reader.readAsDataURL(files[0]);
    } else if (type === "checkbox") {
      setNewProduct(prev => ({ ...prev, [name]: checked }));
    } else {
      setNewProduct(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    const res = await fetch("http://localhost:5000/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newProduct),
    });
    const data = await res.json();
    setProducts([...products, data]);
    setShowForm(false);
    setNewProduct({ name: "", description: "", image: "", inStock: true, price: "" });
  };

  return (
    <div className="admin-products">
      <h2>Products</h2>
      <button onClick={() => setShowForm(!showForm)}>Add Product</button>

      {showForm && (
        <form className="product-form" onSubmit={handleAddProduct}>
          <input type="text" name="name" placeholder="Product Name" value={newProduct.name} onChange={handleInputChange} required />
          <input type="text" name="description" placeholder="Description" value={newProduct.description} onChange={handleInputChange} required />
          <input type="file" name="image" accept="image/*" onChange={handleInputChange} />
          <label>
            In Stock:
            <input type="checkbox" name="inStock" checked={newProduct.inStock} onChange={handleInputChange} />
          </label>
          <input type="number" name="price" placeholder="Price" value={newProduct.price} onChange={handleInputChange} required />
          <button type="submit">Submit</button>
        </form>
      )}

      <table>
        <thead>
          <tr>
            <th>Image</th><th>Name</th><th>Description</th><th>Stock</th><th>Price</th>
          </tr>
        </thead>
        <tbody>
          {products.map(p => (
            <tr key={p._id}>
              <td><img src={p.image} alt={p.name} height="50" /></td>
              <td>{p.name}</td>
              <td>{p.description}</td>
              <td>{p.inStock ? "Yes" : "No"}</td>
              <td>₹{p.price}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AdminProducts;
