import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import './App.css';
import { starterBooks } from './data.js';

// Start with the 10 initial library books only. Counts always come from this real list.
if (!localStorage.getItem('books')) localStorage.setItem('books', JSON.stringify(starterBooks.slice(0, 10)));
// Student count starts at zero and grows only when real users sign up.
if (!localStorage.getItem('students')) localStorage.setItem('students', JSON.stringify([]));
if (!localStorage.getItem('booknestTheme')) localStorage.setItem('booknestTheme','light');
const registeredUsers = JSON.parse(localStorage.getItem('booknestUsers') || '[]');
const studentRows = JSON.parse(localStorage.getItem('students') || '[]');
const knownEmails = new Set(studentRows.map(s => String(s.email).toLowerCase()));
const syncedRows = registeredUsers.filter(u => !knownEmails.has(String(u.email).toLowerCase())).map(u => ({ id: u.id || Date.now() + Math.random(), name: u.name, email: u.email, phone: u.phone || '', location: u.location || '' }));
if (syncedRows.length) localStorage.setItem('students', JSON.stringify([...studentRows, ...syncedRows]));

ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
