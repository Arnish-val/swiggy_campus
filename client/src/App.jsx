/**
 * App.jsx
 * Root application component defining routes and wrapping providers
 * (BrowserRouter, AuthProvider, CartProvider, ToastProvider) around the sticky Header and pages.
 */

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import { CartProvider } from './CartContext';
import Header from './components/Header';
import Home from './pages/Home';
import Restaurant from './pages/Restaurant';
import Cart from './pages/Cart';
import Orders from './pages/Orders';
import OrderStatus from './pages/OrderStatus';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import RequireRole from './components/RequireRole';
import { ToastProvider } from './components/ui';
import StudentHome from './pages/campus/StudentHome';
import RestaurantHome from './pages/campus/RestaurantHome';
import VerifyQueue from './pages/campus/VerifyQueue';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <ToastProvider>
          <Header />
          <main className="page">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/restaurant/:id" element={<Restaurant />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/orders/:id" element={<OrderStatus />} />
              <Route path="/login" element={<Login />} />
              <Route path="/dashboard" element={<Dashboard />} />
              {/* Campus Connect sponsorship marketplace */}
              <Route
                path="/campus/student"
                element={<RequireRole roles={['customer']}><StudentHome /></RequireRole>}
              />
              <Route
                path="/campus/restaurant"
                element={<RequireRole roles={['restaurant']}><RestaurantHome /></RequireRole>}
              />
              <Route
                path="/campus/verify"
                element={<RequireRole roles={['verifier']}><VerifyQueue /></RequireRole>}
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          </ToastProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
