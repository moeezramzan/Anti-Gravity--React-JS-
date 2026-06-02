import React, { useState, useEffect, useRef } from 'react';
import './Calculator.css';

// Sound feedback synthesizer using Web Audio API
const playClickSound = (type = 'click') => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.08);
    } else if (type === 'op') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(900, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.06);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.06);
    } else if (type === 'equals') {
      // Pleasant double synth click
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(780, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.12);
    } else if (type === 'clear') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.2);
    }
  } catch (e) {
    console.warn("Audio Context blocked or failed:", e);
  }
};

// Safe, precise math expression evaluator
const evaluateFormula = (expr) => {
  // Clean expression: only numbers, decimals, + - * / and %
  const sanitized = expr.replace(/[^0-9+\-*/.%\s]/g, '');
  if (!sanitized.trim()) return '0';
  
  try {
    const tokens = sanitized.split(/(\s+)/).filter(t => t.trim().length > 0);
    
    // Evaluate multiplication and division first
    let i = 0;
    while (i < tokens.length) {
      const token = tokens[i];
      if (token === '*' || token === '/') {
        const left = parseFloat(tokens[i - 1]);
        const right = parseFloat(tokens[i + 1]);
        
        if (isNaN(left) || isNaN(right)) {
          throw new Error("Invalid format");
        }
        
        let val = 0;
        if (token === '*') val = left * right;
        if (token === '/') {
          if (right === 0) throw new Error("DivByZero");
          val = left / right;
        }
        
        tokens.splice(i - 1, 3, val.toString());
        i--;
      } else {
        i++;
      }
    }
    
    // Evaluate addition and subtraction
    i = 0;
    let total = parseFloat(tokens[0]);
    if (isNaN(total)) return 'Error';
    
    while (i < tokens.length - 1) {
      const op = tokens[i + 1];
      const right = parseFloat(tokens[i + 2]);
      if (isNaN(right)) return 'Error';
      
      if (op === '+') {
        total += right;
      } else if (op === '-') {
        total -= right;
      }
      i += 2;
    }
    
    if (isNaN(total) || !isFinite(total)) return 'Error';
    
    // Round to avoid floating point anomalies (e.g. 0.1 + 0.2 = 0.300000004)
    return Number(total.toFixed(10)).toString();
  } catch (err) {
    if (err.message === "DivByZero") return "Cannot divide by 0";
    return 'Error';
  }
};

export default function Calculator({ theme, toggleTheme }) {
  const [formula, setFormula] = useState('');
  const [display, setDisplay] = useState('0');
  const [isCalculated, setIsCalculated] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeKey, setActiveKey] = useState(null);
  const [history, setHistory] = useState(() => {
    const saved = localStorage.getItem('calc_history');
    return saved ? JSON.parse(saved) : [];
  });
  const [showHistory, setShowHistory] = useState(false);
  
  const displayEndRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('calc_history', JSON.stringify(history));
  }, [history]);

  // Scroll display to the right when values overflow
  useEffect(() => {
    if (displayEndRef.current) {
      displayEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'end' });
    }
  }, [display, formula]);

  // Dynamic sound player
  const playSound = (type) => {
    if (soundEnabled) playClickSound(type);
  };

  // State setters
  const handleDigit = (digit) => {
    playSound('click');
    if (isCalculated) {
      setDisplay(digit);
      setFormula(digit);
      setIsCalculated(false);
      return;
    }

    if (display === '0') {
      setDisplay(digit);
      setFormula(prev => {
        // Replace last character if it is a single 0, else append
        if (prev === '0' || prev.endsWith(' 0')) {
          return prev.slice(0, -1) + digit;
        }
        return prev + digit;
      });
    } else {
      setDisplay(prev => prev + digit);
      setFormula(prev => prev + digit);
    }
  };

  const handleOperator = (op) => {
    playSound('op');
    
    // Map asterisk or slash to visual operators
    const displayOp = op === '*' ? '×' : op === '/' ? '÷' : op;
    
    if (isCalculated) {
      // Start formula with previous result
      setFormula(display + ' ' + op + ' ');
      setDisplay('0');
      setIsCalculated(false);
      return;
    }

    // Check if formula ends with an operator and space
    const trimmed = formula.trim();
    const lastChar = trimmed[trimmed.length - 1];
    const isLastCharOp = ['+', '-', '*', '/'].includes(lastChar);

    if (isLastCharOp && display === '0') {
      // Replace previous operator
      setFormula(prev => {
        const parts = prev.trim().split(' ');
        parts[parts.length - 1] = op;
        return parts.join(' ') + ' ';
      });
    } else {
      setFormula(prev => prev + ' ' + op + ' ');
      setDisplay('0');
    }
  };

  const handleDecimal = () => {
    playSound('click');
    if (isCalculated) {
      setDisplay('0.');
      setFormula('0.');
      setIsCalculated(false);
      return;
    }

    if (!display.includes('.')) {
      setDisplay(prev => prev + '.');
      setFormula(prev => {
        if (prev.endsWith(' ') || prev === '') {
          return prev + '0.';
        }
        return prev + '.';
      });
    }
  };

  const handleClear = () => {
    playSound('clear');
    setDisplay('0');
    setFormula('');
    setIsCalculated(false);
  };

  const handleBackspace = () => {
    playSound('click');
    if (isCalculated) {
      handleClear();
      return;
    }

    if (display.length > 1) {
      setDisplay(prev => prev.slice(0, -1));
      setFormula(prev => {
        const trimmed = prev.trim();
        // If it ends with operator space, backspace is complex, just remove last char of formula
        return prev.slice(0, -1);
      });
    } else {
      setDisplay('0');
      setFormula(prev => {
        if (prev.length > 0) return prev.slice(0, -1);
        return '';
      });
    }
  };

  const handleToggleSign = () => {
    playSound('op');
    if (display === '0') return;

    if (isCalculated) {
      const reversed = (parseFloat(display) * -1).toString();
      setDisplay(reversed);
      setFormula(reversed);
      setIsCalculated(false);
      return;
    }

    // Toggle current display value sign
    const val = parseFloat(display);
    if (isNaN(val)) return;

    const toggled = (val * -1).toString();
    setDisplay(toggled);
    
    // Replace the last operand in the formula
    setFormula(prev => {
      const parts = prev.trim().split(' ');
      if (parts.length > 0) {
        parts[parts.length - 1] = toggled;
        return parts.join(' ');
      }
      return toggled;
    });
  };

  const handlePercentage = () => {
    playSound('op');
    const val = parseFloat(display);
    if (isNaN(val) || val === 0) return;

    const percentVal = (val / 100).toString();
    setDisplay(percentVal);
    
    setFormula(prev => {
      const parts = prev.trim().split(' ');
      if (parts.length > 0) {
        parts[parts.length - 1] = percentVal;
        return parts.join(' ');
      }
      return percentVal;
    });
  };

  const handleEquals = () => {
    if (!formula || isCalculated) return;
    
    playSound('equals');
    
    // Check if formula ends with an operator, if so, strip it
    let cleanFormula = formula.trim();
    const lastChar = cleanFormula[cleanFormula.length - 1];
    if (['+', '-', '*', '/'].includes(lastChar)) {
      cleanFormula = cleanFormula.slice(0, -1).trim();
    }

    const result = evaluateFormula(cleanFormula);
    
    // Append to history
    if (result !== 'Error' && result !== 'Cannot divide by 0') {
      const historyItem = {
        id: Date.now(),
        expression: cleanFormula.replace(/\*/g, '×').replace(/\//g, '÷'),
        result: result
      };
      setHistory(prev => [historyItem, ...prev].slice(0, 50)); // limit to last 50 items
    }

    setDisplay(result);
    setFormula(cleanFormula);
    setIsCalculated(true);
  };

  // Keyboard Event Handlers
  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key;

      // Prevent default scrolling for Spacebar/Arrow Keys if needed, but not all keys
      if (key === 'Enter' || key === ' ') {
        e.preventDefault();
      }

      if (/[0-9]/.test(key)) {
        handleDigit(key);
        setActiveKey(key);
      } else if (key === '.') {
        handleDecimal();
        setActiveKey('.');
      } else if (key === '+') {
        handleOperator('+');
        setActiveKey('+');
      } else if (key === '-') {
        handleOperator('-');
        setActiveKey('-');
      } else if (key === '*') {
        handleOperator('*');
        setActiveKey('*');
      } else if (key === '/') {
        handleOperator('/');
        setActiveKey('/');
      } else if (key === 'Enter' || key === '=') {
        handleEquals();
        setActiveKey('=');
      } else if (key === 'Backspace') {
        handleBackspace();
        setActiveKey('backspace');
      } else if (key === 'Escape' || key === 'c' || key === 'C') {
        handleClear();
        setActiveKey('c');
      } else if (key === '%') {
        handlePercentage();
        setActiveKey('%');
      }
    };

    const handleKeyUp = () => {
      setActiveKey(null);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [formula, display, isCalculated, soundEnabled]);

  const loadHistoryItem = (item) => {
    playSound('click');
    setDisplay(item.result);
    setFormula(item.result);
    setIsCalculated(true);
    setShowHistory(false);
  };

  const clearHistory = () => {
    playSound('clear');
    setHistory([]);
  };

  // Replace operator symbols for nice output display
  const renderFormula = () => {
    if (!formula) return '\u00A0'; // Non-breaking space to preserve height
    return formula.replace(/\*/g, ' × ').replace(/\//g, ' ÷ ');
  };

  return (
    <div className="calculator-container">
      {/* Top Utility Controls */}
      <div className="calc-utilities">
        <button 
          onClick={toggleTheme} 
          className="utility-btn theme-toggle" 
          aria-label="Toggle Theme"
          title="Toggle Theme"
        >
          {theme === 'dark' ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
          )}
        </button>

        <button 
          onClick={() => { playSound('click'); setSoundEnabled(!soundEnabled); }} 
          className={`utility-btn sound-toggle ${soundEnabled ? 'active' : ''}`}
          aria-label="Toggle Sound"
          title="Toggle Sound"
        >
          {soundEnabled ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
          )}
        </button>

        <button 
          onClick={() => { playSound('click'); setShowHistory(!showHistory); }} 
          className={`utility-btn history-toggle ${showHistory ? 'active' : ''}`}
          aria-label="Calculation History"
          title="Calculation History"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        </button>
      </div>

      {/* Main Glass Calculator Card */}
      <div className="calculator-card">
        {/* Screen/Display area */}
        <div className="calc-screen">
          <div className="formula-display">{renderFormula()}</div>
          <div className="result-display">
            <div className="scroll-wrapper">
              <span className="result-text">{display}</span>
              <div ref={displayEndRef} />
            </div>
          </div>
        </div>

        {/* Buttons Grid */}
        <div className="calc-grid">
          {/* Row 1 */}
          <button 
            onClick={handleClear} 
            className={`calc-btn fn-btn ${activeKey === 'c' ? 'active' : ''}`}
          >
            AC
          </button>
          <button 
            onClick={handleToggleSign} 
            className="calc-btn fn-btn"
          >
            +/-
          </button>
          <button 
            onClick={handlePercentage} 
            className={`calc-btn fn-btn ${activeKey === '%' ? 'active' : ''}`}
          >
            %
          </button>
          <button 
            onClick={() => handleOperator('/')} 
            className={`calc-btn op-btn ${activeKey === '/' ? 'active' : ''}`}
          >
            ÷
          </button>

          {/* Row 2 */}
          <button 
            onClick={() => handleDigit('7')} 
            className={`calc-btn num-btn ${activeKey === '7' ? 'active' : ''}`}
          >
            7
          </button>
          <button 
            onClick={() => handleDigit('8')} 
            className={`calc-btn num-btn ${activeKey === '8' ? 'active' : ''}`}
          >
            8
          </button>
          <button 
            onClick={() => handleDigit('9')} 
            className={`calc-btn num-btn ${activeKey === '9' ? 'active' : ''}`}
          >
            9
          </button>
          <button 
            onClick={() => handleOperator('*')} 
            className={`calc-btn op-btn ${activeKey === '*' ? 'active' : ''}`}
          >
            ×
          </button>

          {/* Row 3 */}
          <button 
            onClick={() => handleDigit('4')} 
            className={`calc-btn num-btn ${activeKey === '4' ? 'active' : ''}`}
          >
            4
          </button>
          <button 
            onClick={() => handleDigit('5')} 
            className={`calc-btn num-btn ${activeKey === '5' ? 'active' : ''}`}
          >
            5
          </button>
          <button 
            onClick={() => handleDigit('6')} 
            className={`calc-btn num-btn ${activeKey === '6' ? 'active' : ''}`}
          >
            6
          </button>
          <button 
            onClick={() => handleOperator('-')} 
            className={`calc-btn op-btn ${activeKey === '-' ? 'active' : ''}`}
          >
            −
          </button>

          {/* Row 4 */}
          <button 
            onClick={() => handleDigit('1')} 
            className={`calc-btn num-btn ${activeKey === '1' ? 'active' : ''}`}
          >
            1
          </button>
          <button 
            onClick={() => handleDigit('2')} 
            className={`calc-btn num-btn ${activeKey === '2' ? 'active' : ''}`}
          >
            2
          </button>
          <button 
            onClick={() => handleDigit('3')} 
            className={`calc-btn num-btn ${activeKey === '3' ? 'active' : ''}`}
          >
            3
          </button>
          <button 
            onClick={() => handleOperator('+')} 
            className={`calc-btn op-btn ${activeKey === '+' ? 'active' : ''}`}
          >
            +
          </button>

          {/* Row 5 */}
          <button 
            onClick={() => handleDigit('0')} 
            className={`calc-btn num-btn double-width ${activeKey === '0' ? 'active' : ''}`}
          >
            0
          </button>
          <button 
            onClick={handleDecimal} 
            className={`calc-btn num-btn ${activeKey === '.' ? 'active' : ''}`}
          >
            .
          </button>
          <button 
            onClick={handleEquals} 
            className={`calc-btn equals-btn ${activeKey === '=' ? 'active' : ''}`}
          >
            =
          </button>
        </div>

        {/* Slide-out History Panel */}
        <div className={`history-panel ${showHistory ? 'open' : ''}`}>
          <div className="history-header">
            <h3>History</h3>
            {history.length > 0 && (
              <button onClick={clearHistory} className="clear-history-btn">
                Clear
              </button>
            )}
          </div>
          <div className="history-list">
            {history.length === 0 ? (
              <div className="empty-history">No calculations yet</div>
            ) : (
              history.map((item) => (
                <div 
                  key={item.id} 
                  onClick={() => loadHistoryItem(item)} 
                  className="history-item"
                  title="Click to load result"
                >
                  <div className="history-expr">{item.expression}</div>
                  <div className="history-res">= {item.result}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      
      {/* Keyboard Helper */}
      <div className="keyboard-helper">
        <span>Keyboard input active</span>
        <div className="badge">Esc</div>
        <span>Clear</span>
        <div className="badge">Enter</div>
        <span>Equal</span>
      </div>
    </div>
  );
}
