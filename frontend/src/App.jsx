import React, { useEffect, useState } from 'react';
import LoginPage from './pages/LoginPage';
import HealthTrackSite from './pages/HealthTrackSite';

const SESSION_STORAGE_KEY = 'healthtrack_session';

export default function App() {
  const [session, setSession] = useState(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (session) {
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      } else {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted browser contexts
    }
  }, [session]);

  if (!session) {
    return (
      <LoginPage
        onLogin={(nextSession) => {
          setSession(nextSession);
        }}
      />
    );
  }

  return (
    <HealthTrackSite
      session={session}
      onChangePatientId={(newPatientId) =>
        setSession((prev) => ({
          ...prev,
          patientId: newPatientId,
        }))
      }
      onSignOut={() => setSession(null)}
    />
  );
}
