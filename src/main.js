import { jsx as _jsx } from "react/jsx-runtime";
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
createRoot(document.getElementById('root')).render(_jsx(StrictMode, { children: _jsx(App, {}) }));
// Offline režim jen na vlastním webu; ve vloženém náhledu se service worker nepovolí.
if ('serviceWorker' in navigator && import.meta.env.PROD && window.self === window.top) {
    navigator.serviceWorker.register('./sw.js').catch(() => { });
}
