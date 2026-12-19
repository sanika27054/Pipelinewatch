import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { PipelinesProvider } from './context/PipelinesContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import PipelineDetail from './pages/PipelineDetail';
import BuildDetail from './pages/BuildDetail';
import NotFound from './pages/NotFound';
import AuthPage from './pages/AuthPage';

function PrivateLayout() {
  const { user, loading, error } = useAuth();

  if (loading) return <p className="auth-loading">Loading your workspace...</p>;
  if (error) return <p className="error-text auth-loading">Could not verify your session: {error}</p>;
  if (!user) return <Navigate to="/register" replace />;

  return (
    <PipelinesProvider>
      <div className="shell">
        <Sidebar />
        <main className="main"><Outlet /></main>
      </div>
    </PipelinesProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="/register" element={<AuthPage />} />
          <Route element={<PrivateLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/pipelines/:id" element={<PipelineDetail />} />
            <Route path="/builds/:id" element={<BuildDetail />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
