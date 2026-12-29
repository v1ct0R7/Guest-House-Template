import React from 'react';
import ReactDOM from 'react-dom/client';
import { FluentProvider } from '@fluentui/react-components';
import { vilaLightTheme } from './theme';
import { BrowserRouter } from 'react-router-dom';
import App from './pages/App';
import './styles.css';

// The installed app covers /admin/ (with the slash), so open every session inside it.
if (window.location.pathname === '/admin') window.history.replaceState(null, '', `/admin/${window.location.search}${window.location.hash}`);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><FluentProvider theme={vilaLightTheme}><BrowserRouter><App /></BrowserRouter></FluentProvider></React.StrictMode>
);
