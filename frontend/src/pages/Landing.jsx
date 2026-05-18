import React from 'react';
import { useNavigate } from 'react-router-dom';
import { User, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { useQueue } from '../context/QueueContext.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';

const Landing = () => {
  const navigate = useNavigate();
  const { setUserRole } = useQueue();

  const handleSelectRole = (role) => {
    console.log('Selected role:', role);
    setUserRole(role);
    if (role === 'patient') {
      console.log('Navigating to /clinics');
      navigate('/clinics');
    } else {
      console.log('Navigating to /admin/auth');
      navigate('/admin/auth');
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen relative overflow-hidden flex flex-col items-center justify-center p-6"
    >

      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center mb-12 z-10"
      >
        <h1 className="text-5xl md:text-6xl font-extrabold text-black dark:text-white mb-4 tracking-tighter">
          Queue<span className="text-primary">Less</span>
        </h1>
        <p className="text-gray-500 dark:text-gray-400 text-lg max-w-md mx-auto px-4">
          The smart way to manage your wait. Join the queue remotely and save your time.
        </p>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 100 }}
        className="w-full max-w-2xl px-4 z-10"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
          {/* Patient Selection */}
          <Card 
            className="flex flex-col items-center text-center p-8 cursor-pointer hover:border-primary/50 group h-full dark:bg-gray-800 dark:border-gray-700"
            onClick={() => handleSelectRole('patient')}
          >
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mb-6 group-hover:scale-110 transition-transform">
              <User size={32} />
            </div>
            <h2 className="text-2xl font-bold mb-3 text-gray-900 dark:text-white">I am a Patient</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-8 flex-1">
              Find a clinic, join the queue, and track your status in real-time.
            </p>
            <div className="w-full mt-auto">
              <Button variant="primary" className="w-full text-lg">
                Get Started
              </Button>
            </div>
          </Card>

          {/* Admin Selection */}
          <Card 
            className="flex flex-col items-center text-center p-8 cursor-pointer hover:border-gray-400 group h-full dark:bg-gray-800 dark:border-gray-700"
            onClick={() => handleSelectRole('admin')}
          >
            <div className="w-16 h-16 bg-black dark:bg-white rounded-2xl flex items-center justify-center text-white dark:text-black mb-6 group-hover:scale-110 transition-transform">
              <ShieldCheck size={32} />
            </div>
            <h2 className="text-2xl font-bold mb-3 text-gray-900 dark:text-white">Clinic Admin</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-8 flex-1">
              Manage your clinic queue, register new clinics, and call patients.
            </p>
            <div className="w-full mt-auto">
              <Button variant="dark" className="w-full text-lg">
                Admin Portal
              </Button>
            </div>
          </Card>
        </div>
      </motion.div>

      <motion.p 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="mt-16 text-sm text-gray-400 dark:text-gray-600 z-10"
      >
        Trusted by 50+ clinics across the city.
      </motion.p>
    </motion.div>
  );
};

export default Landing;
