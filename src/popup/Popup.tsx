import { useState } from 'react';
import './Popup.css';

function Popup() {
  const [count, setCount] = useState(0);

  return (
    <div className="popup">
      <h1>Chrome Extension</h1>
      <p>React + Vite + TypeScript</p>
      <div className="card">
        <button onClick={() => setCount((c) => c + 1)}>
          Count: {count}
        </button>
      </div>
    </div>
  );
}

export default Popup;
