// Melee rebirth preview entry (melee.html). Own root, own scoped stylesheet: the baseball app is untouched.
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './ui/App.jsx';
import Campaign from './ui/Campaign.jsx';
import './ui/melee.css';
import './ui/campaign.css';

const params = new URLSearchParams(window.location.search);
const duel = params.has('duel') || params.has('start') || params.has('sockets');
createRoot(document.getElementById('melee-root')).render(duel ? <App /> : <Campaign />);
