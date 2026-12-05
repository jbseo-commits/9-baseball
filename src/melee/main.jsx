// Melee rebirth preview entry (melee.html). Own root, own scoped stylesheet: the baseball app is untouched.
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './ui/App.jsx';
import './ui/melee.css';

createRoot(document.getElementById('melee-root')).render(<App />);
