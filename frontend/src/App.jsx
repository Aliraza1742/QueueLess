import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useQueue } from './context/QueueContext.jsx';
import BackgroundAnimation from './components/ui/BackgroundAnimation.jsx';

// Actual Page Components
import Landing from './pages/Landing.jsx';
import ClinicSelection from './pages/patient/ClinicSelection.jsx';
import TokenSelection from './pages/patient/TokenSelection.jsx';
import QueueStatus from './pages/patient/QueueStatus.jsx';
import AdminAuth from './pages/admin/AdminAuth.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';

function App() {
  const { userRole } = useQueue();

  const location = useLocation();

  return (
    <div className="min-h-screen relative text-gray-900 dark:text-white">
      <BackgroundAnimation />
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          {/* Public Routes */}
          <Route path="/" element={<Landing />} />
          
          {/* Patient Flow */}
          <Route path="/clinics" element={<ClinicSelection />} />
          <Route path="/token/:clinicId" element={<TokenSelection />} />
          <Route path="/status/:tokenId" element={<QueueStatus />} />
          
          {/* Admin Flow */}
          <Route path="/admin/auth" element={<AdminAuth />} />
          <Route path="/admin/login" element={<AdminAuth />} /> 
          <Route path="/admin/register" element={<AdminAuth />} />
          
          <Route path="/admin/dashboard" element={
            userRole === 'admin' ? <AdminDashboard /> : <Navigate to="/admin/auth" />
          } />

          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </AnimatePresence>
    </div>
  );
}

export default App;
