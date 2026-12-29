import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import EventsPage from './pages/EventsPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';

function NotFound() {
  return <main className="mx-auto max-w-7xl px-4 py-24 text-center"><h1 className="text-3xl font-extrabold">Page not found</h1><a className="mt-4 inline-block font-bold text-blue-600" href="/">Back to events</a></main>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-slate-50">
          <Navbar />
          <Routes>
            <Route path="/" element={<EventsPage />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/signup" element={<AuthPage mode="signup" />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<DashboardPage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
          <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-400">© {new Date().getFullYear()} EventX. Build something extraordinary.</footer>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
