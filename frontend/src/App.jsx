import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import ProjectWorkspace from './pages/ProjectWorkspace';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import ThemeProvider from './components/ThemeProvider';
import AlertModal from './components/modals/AlertModal';
import ConfirmModal from './components/modals/ConfirmModal';
import PromptModal from './components/modals/PromptModal';
import 'reactflow/dist/style.css';
import './index.css';

// Simple PrivateRoute wrapper
const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <ThemeProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/project/:projectId" element={<PrivateRoute><ProjectWorkspace /></PrivateRoute>} />
          <Route path="/project/:projectId/:tab" element={<PrivateRoute><ProjectWorkspace /></PrivateRoute>} />
        </Routes>
      </Router>
      <AlertModal />
      <ConfirmModal />
      <PromptModal />
    </ThemeProvider>
  );
}

export default App;
