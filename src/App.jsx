import React, { useState, useEffect } from 'react';
import './App.css';
import Calculator from './components/Calculator';

function App() {
  const [theme, setTheme] = useState(() => {
    // Try to load theme from localStorage or default to user preference
    const savedTheme = localStorage.getItem('calc_theme');
    if (savedTheme) return savedTheme;
    
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  });

  // Apply theme to document elements
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('calc_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <>
      {/* Dynamic Floating Glows for visual depth */}
      <div className="glow-container">
        <div className="glow-circle glow-1" />
        <div className="glow-circle glow-2" />
      </div>

      <div className="app-container">
        <header className="app-header">
          <div className="logo-area">
            <span className="logo-dot" />
            <span className="logo-text">AURA</span>
          </div>
          <span className="subtitle">Calculator</span>
        </header>

        <main id="main-content" style={{ width: '100%' }}>
          <Calculator theme={theme} toggleTheme={toggleTheme} />
        </main>

        <footer className="app-footer">
          <p>
            Designed with visual excellence. Uses physical key events or click/touch inputs.
          </p>
        </footer>
      </div>
    </>
  );
}

export default App;
