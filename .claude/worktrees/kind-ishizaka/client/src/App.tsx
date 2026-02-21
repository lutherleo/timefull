import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { LoginPage } from './pages/LoginPage';
import { Home } from './pages/Home';
import { MeetingPage } from './pages/MeetingPage';
import { RSVPPage } from './pages/RSVPPage';
import { Spinner } from './components/ui/Spinner';

function App() {
  const { user, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public RSVP route - server handles the actual redirect */}
        <Route path="/rsvp/*" element={<RSVPPage />} />

        {!user ? (
          <>
            <Route path="/login" element={<LoginPage />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        ) : (
          <>
            <Route path="/" element={<Home user={user} onLogout={logout} />} />
            <Route path="/meetings/:id" element={<MeetingPage currentUser={user} />} />
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        )}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
