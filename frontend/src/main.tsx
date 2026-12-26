import React from 'react';
import ReactDOM from 'react-dom/client';
import { FluentProvider } from '@fluentui/react-components';
import { vilaDarkTheme, vilaLightTheme } from './theme';
import { BrowserRouter } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import App from './pages/App';
import { GuestAuthProvider } from './contexts/GuestAuthContext';
import { SiteSettingsProvider, useSiteSettings } from './contexts/SiteSettingsContext';
import './styles.css';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

function SiteFluentProvider({ children }: { children: React.ReactNode }) {
  const { theme } = useSiteSettings();
  return <FluentProvider theme={theme === 'dark' ? vilaDarkTheme : vilaLightTheme}>{children}</FluentProvider>;
}

function Root() {
  const app = <SiteSettingsProvider><SiteFluentProvider><GuestAuthProvider><BrowserRouter><App /></BrowserRouter></GuestAuthProvider></SiteFluentProvider></SiteSettingsProvider>;
  return googleClientId ? <GoogleOAuthProvider clientId={googleClientId}>{app}</GoogleOAuthProvider> : app;
}

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><Root /></React.StrictMode>);
