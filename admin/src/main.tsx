import React from 'react';
import ReactDOM from 'react-dom/client';
import { FluentProvider } from '@fluentui/react-components';
import { vilaLightTheme } from './theme';
import { BrowserRouter } from 'react-router-dom';
import App from './pages/App';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><FluentProvider theme={vilaLightTheme}><BrowserRouter><App /></BrowserRouter></FluentProvider></React.StrictMode>
);
