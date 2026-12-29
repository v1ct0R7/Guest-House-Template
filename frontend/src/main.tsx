import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import App from './pages/App';
import { GuestAuthProvider } from './contexts/GuestAuthContext';
import { SiteSettingsProvider } from './contexts/SiteSettingsContext';
import './styles.css';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

function Root() {
  const app = <SiteSettingsProvider><GuestAuthProvider><BrowserRouter><App /></BrowserRouter></GuestAuthProvider></SiteSettingsProvider>;
  return googleClientId ? <GoogleOAuthProvider clientId={googleClientId}>{app}</GoogleOAuthProvider> : app;
}

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><Root /></React.StrictMode>);
