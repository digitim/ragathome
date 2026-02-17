import React, { useState } from 'react';
import './App.css';
import { config } from './config';
import { Upload } from './upload';

function App() {
  const [inputValue, setInputValue] = useState('');

  const handleSend = () => {
    if (inputValue.trim()) {
      console.log('Sending:', inputValue);
      console.log('Service endpoint:', config.serviceEndpoint);
      // TODO: Implement send functionality using getApiUrl('/your-endpoint')
      setInputValue('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  return (
    <div className="App">
      <Upload />
      <div className="input-container">
        <input
          type="text"
          className="text-input"
          placeholder="Enter your query..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyPress}
        />
        <button className="send-button" onClick={handleSend}>
          Send
        </button>
      </div>
    </div>
  );
}

export default App;
