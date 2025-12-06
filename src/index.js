import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

// Mock global variables if they don't exist
if (typeof window.__firebase_config === 'undefined') {
  window.__firebase_config = JSON.stringify({
    apiKey: "AIzaSyDUMMY_API_KEY",
    authDomain: "ledger-ai.firebaseapp.com",
    projectId: "ledger-ai",
    storageBucket: "ledger-ai.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abcdef123456"
  });
}

if (typeof window.__app_id === 'undefined') {
  window.__app_id = 'ledger-ai-local';
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
