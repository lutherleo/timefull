import { GoogleLoginButton } from '../components/auth/GoogleLoginButton';

export function LoginPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-sm text-center space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-brand-600">Timefull</h1>
          <p className="text-gray-500 mt-1 text-sm">Schedule meetings, track attendance</p>
        </div>

        <div className="space-y-3 text-left text-sm text-gray-600">
          <div className="flex items-start gap-2">
            <span className="text-brand-500">📅</span>
            <span>when2meet-style availability polling</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-brand-500">🗓</span>
            <span>Google Calendar sync</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-brand-500">✉️</span>
            <span>Email invites with Yes/No RSVP</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-brand-500">📊</span>
            <span>Attendance tracking vs. RSVP</span>
          </div>
        </div>

        <GoogleLoginButton />
      </div>
    </div>
  );
}
