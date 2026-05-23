import { Navigate, Route, Routes } from 'react-router-dom'
import AdminRoute from '@/components/AdminRoute'
import GuestOnlyRoute from '@/components/GuestOnlyRoute'
import AdminProductsShell from '@/components/admin/AdminProductsShell'
import AdminPage from '@/pages/admin/AdminPage'
import AdminOrdersPage from '@/pages/admin/AdminOrdersPage'
import AdminProductListPage from '@/pages/admin/AdminProductListPage'
import AdminProductNewPage from '@/pages/admin/AdminProductNewPage'
import CartPage from '@/pages/CartPage'
import CheckoutPage from '@/pages/CheckoutPage'
import HomePage from '@/pages/HomePage'
import OrderDetailPage from '@/pages/OrderDetailPage'
import OrderListPage from '@/pages/OrderListPage'
import LoginPage from '@/pages/LoginPage'
import ProductDetailPage from '@/pages/ProductDetailPage'
import SignUpPage from '@/pages/SignUpPage'
import './App.css'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/products/:id" element={<ProductDetailPage />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/orders" element={<OrderListPage />} />
      <Route path="/orders/:id" element={<OrderDetailPage />} />
      <Route
        path="/login"
        element={
          <GuestOnlyRoute>
            <LoginPage />
          </GuestOnlyRoute>
        }
      />
      <Route
        path="/signup"
        element={
          <GuestOnlyRoute>
            <SignUpPage />
          </GuestOnlyRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/products"
        element={
          <AdminRoute>
            <AdminProductsShell />
          </AdminRoute>
        }
      >
        <Route index element={<AdminProductListPage />} />
        <Route path="new" element={<AdminProductNewPage />} />
      </Route>
      <Route
        path="/admin/orders"
        element={
          <AdminRoute>
            <AdminOrdersPage />
          </AdminRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
