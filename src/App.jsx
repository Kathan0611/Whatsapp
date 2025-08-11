import { useState } from 'react';
import Home from '../src/pages/Home';

export default function App() {
  // const [email, setEmail] = useState('');
  // const [password, setPassword] = useState('');

  // const handleSubmit = (e) => {
  //   e.preventDefault();
  //   console.log('Email:', email);
  //   console.log('Password:', password);
    
  // };

  return (
    <div style={{ maxWidth: 400, margin: 'auto', padding: 20 }}>
          <Home />
    </div>
  );
}
