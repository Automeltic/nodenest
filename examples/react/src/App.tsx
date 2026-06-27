import React from 'react';
import ReactDOM from 'react-dom/client';
import { NodeNestComponent } from '@nodenest/sdk';

function App() {
  return (
    <div style={{ padding: '40px', fontFamily: 'sans-serif' }}>
      <h1>NodeNest React Example</h1>
      <p>This component is loaded dynamically from the NodeNest registry:</p>
      <NodeNestComponent
        owner="testuser"
        name="test-button"
        props={{ text: 'Hello from NodeNest!', color: '#0070f3' }}
        hotReload={true}
        fallback={<div style={{ padding: '16px', color: '#666' }}>Loading component...</div>}
      />
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<App />);
