// This page is only shown if the server redirects back to the client.
// The actual RSVP logic runs on the server at /rsvp/:token/yes|no
// and renders its own HTML confirmation. This page is a fallback.

export function RSVPPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow p-8 text-center">
        <h1 className="text-xl font-bold text-gray-900">Processing your RSVP...</h1>
        <p className="text-gray-500 mt-2 text-sm">If this page stays here, try the link again.</p>
      </div>
    </div>
  );
}
