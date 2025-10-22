// src/App.tsx
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Login } from "./components/auth/Login";
import { Signup } from "./components/auth/Signup";
import ProtectedRoute from "./components/routes/ProtectedRoute";
import UnprotectedRoute from "./components/routes/UnprotectedRoute";
import { Dashboard } from "./components/dashboard/Dashboard";
import AiVoiceCall from "./components/VoiceCall";
import { UploadDocuments } from "./components/dashboard/UploadDocuments";

// ----- Protected & Unprotected Route Wrappers -----


// ----- App -----
function App() {
  return (
    <Router>
    <Routes>
      <Route path="/login" element={
        <UnprotectedRoute>
          <Login />
        </UnprotectedRoute>
      } />
      <Route path="/call" element={
        <ProtectedRoute>
          <AiVoiceCall />
        </ProtectedRoute>
      } />
      <Route path="/upload" element={
        <ProtectedRoute>
          <UploadDocuments />
        </ProtectedRoute>
      } />
      <Route path="/signup" element={
        <UnprotectedRoute>
          <Signup />
        </UnprotectedRoute>
      } />
      <Route path="/" element={
        <ProtectedRoute> 
          <Dashboard />
        </ProtectedRoute>
      } />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
    </Routes>
    </Router>
  );
}

export default App;
