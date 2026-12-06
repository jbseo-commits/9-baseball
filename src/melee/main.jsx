// Melee rebirth preview entry (melee.html). Own root, own scoped stylesheet: the baseball app is untouched.
import React from 'react';
import { createRoot } from 'react-dom/client';
import Root from './ui/Root.jsx';
import './ui/melee.css';
import './ui/campaign.css';
import './ui/title.css';

createRoot(document.getElementById('melee-root')).render(<Root />);
