import ReactDOM from 'react-dom/client';
import App from './App';
import { SocketProvider } from './providers/Socket';

ReactDOM.createRoot(document.getElementById('root')).render(
  <SocketProvider>
    <App />
  </SocketProvider>
);

