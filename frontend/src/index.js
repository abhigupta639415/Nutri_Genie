import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css'; // must stay first: it sets the CSS layer order
import '@fontsource-variable/anek-latin/standard.css';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import './theme/built/nutrigenie.css';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
