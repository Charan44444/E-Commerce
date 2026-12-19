import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useCart } from '../context/cart';
import './Cart.css';

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    api(`/api/products/${id}`)
      .then(setProduct)
      .catch((err) => setError(err.message));
  }, [id]);

  const handleAdd = () => {
    addToCart(product, Math.max(1, parseInt(quantity, 10) || 1));
    setAdded(true);
  };

  return (
    <div className="cart-page">
      <button className="link-btn" onClick={() => navigate('/home')}>← Back to shop</button>

      {error && <p className="error-msg">{error}</p>}
      {!product && !error && <p>Loading...</p>}

      {product && (
        <div className="product-details">
          {product.image && <img src={product.image} alt={product.name} />}
          <div>
            <h2>{product.name}</h2>
            <p className="muted">{product.category}</p>
            <p>{product.description}</p>
            <p className="details-price">₹{product.price}</p>

            {product.inStock === false ? (
              <p className="error-msg">Out of stock</p>
            ) : (
              <div className="qty-row">
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => { setQuantity(e.target.value); setAdded(false); }}
                  className="qty-input"
                />
                <button className="checkout-btn" onClick={handleAdd}>Add to Cart</button>
              </div>
            )}
            {added && (
              <p className="order-message">
                Added to cart. <button className="link-btn" onClick={() => navigate('/cart')}>View cart →</button>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetails;
