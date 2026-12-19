import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "./styles/base.css";
import "./styles/store.css";
import "./styles/admin.css";
import App from "./App.jsx";
import ErrorBoundary from "./components/ErrorBoundary";
import { AuthProvider } from "./context/AuthProvider";
import { CartProvider } from "./context/CartProvider";
import { UIProvider } from "./context/UIProvider";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
    <UIProvider>
      <AuthProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </AuthProvider>
    </UIProvider>
    </ErrorBoundary>
  </StrictMode>
);
