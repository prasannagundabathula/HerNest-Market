import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';

import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import AuthModal from './components/common/AuthModal';
import ProtectedRoute from './components/common/ProtectedRoute';

import HomePage from './pages/HomePage';
import ProductsPage from './pages/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import NearbyMakersPage from './pages/NearbyMakersPage';
import SellerRegistrationPage from './pages/SellerRegistrationPage';
import AuthPage from './pages/AuthPage';
import CustomerDashboardPage from './pages/CustomerDashboardPage';
import SellerDashboardPage from './pages/SellerDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <LanguageProvider>
          <AuthProvider>
            <CartProvider>
              <div className="min-h-screen flex flex-col bg-background text-on-background">
                <Header />
                <main className="flex-1">
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/products" element={<ProductsPage />} />
                    <Route path="/products/:idOrSlug" element={<ProductDetailPage />} />
                    <Route path="/nearby" element={<NearbyMakersPage />} />
                    <Route path="/seller-registration" element={<SellerRegistrationPage />} />
                    <Route path="/auth" element={<AuthPage />} />

                    <Route
                      path="/customer-dashboard"
                      element={
                        <ProtectedRoute roles={['CUSTOMER', 'SELLER', 'ADMIN']}>
                          <CustomerDashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/seller-dashboard"
                      element={
                        <ProtectedRoute roles={['SELLER']}>
                          <SellerDashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin-dashboard"
                      element={
                        <ProtectedRoute roles={['ADMIN']}>
                          <AdminDashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="*" element={<HomePage />} />
                  </Routes>
                </main>
                <Footer />
                <AuthModal />
              </div>
            </CartProvider>
          </AuthProvider>
        </LanguageProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
