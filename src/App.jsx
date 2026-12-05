import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import HomePage from './pages/HomePage';
import LegalCategoryPage from './pages/LegalCategoryPage';
import NoticeGeneratorPage from './pages/NoticeGeneratorPage';
import LawyerDirectoryPage from './pages/LawyerDirectoryPage';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

const AUTH_ROUTES = ['/login', '/register'];

function ProtectedDashboard() {
  const { user, checking, error, retry, logout } = useAuth();

  if (checking) return <p role="status" className="p-8 text-center">Checking your session…</p>;
  if (error) {
    return (
      <div className="p-8 text-center">
        <p role="alert">{error}</p>
        <button type="button" className="btn-primary m-2" onClick={retry}>Retry</button>
        <button type="button" className="btn-outline m-2" onClick={logout}>Sign out</button>
      </div>
    );
  }
  return user ? <DashboardPage /> : <Navigate to="/login" replace />;
}

function Layout() {
  const location = useLocation();
  const isAuth = AUTH_ROUTES.includes(location.pathname);

  return (
    <div className={`min-h-screen flex flex-col ${isAuth ? 'bg-navy-950' : 'bg-gray-50'}`}>
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/legal-categories" element={<LegalCategoryPage />} />
          <Route path="/legal-categories/:slug" element={<LegalCategoryPage />} />
          <Route path="/notice-generator" element={<NoticeGeneratorPage />} />
          <Route path="/lawyers" element={<LawyerDirectoryPage />} />
          <Route path="/dashboard" element={<ProtectedDashboard />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </main>
      {!isAuth && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <Layout />
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}
