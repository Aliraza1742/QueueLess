import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, UserPlus, Lock, Mail, Building, ArrowLeft } from 'lucide-react';
import { useQueue } from '../../context/QueueContext.jsx';
import { adminService } from '../../services/api.js';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';

const AdminAuth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    clinicName: '',
    name: '',
    hasDepartments: false,
    departments: [''],
  });
  
  const navigate = useNavigate();
  const { login } = useQueue();

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      if (isLogin) {
        const user = await adminService.login(formData.email, formData.password);
        login(user, 'admin');
        navigate('/admin/dashboard');
      } else {
        const payload = {
          ...formData,
          departments: formData.hasDepartments
            ? formData.departments.map((d) => d.trim()).filter(Boolean)
            : [],
        };
        const user = await adminService.register(payload);
        login(user, 'admin');
        navigate('/admin/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Check your data and try again.');
    } finally {
      setLoading(false);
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

      <Link to="/" className="absolute top-6 left-6 flex items-center px-4 py-2 bg-white dark:bg-gray-800 text-black dark:text-white font-bold rounded-xl hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-all shadow-sm border border-gray-200 dark:border-gray-600 z-20">
        <ArrowLeft size={16} className="mr-2" /> Home
      </Link>

      <div className="w-full max-w-md z-10">
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <div className="w-20 h-20 bg-black dark:bg-white text-white dark:text-black rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
            {isLogin ? <LayoutDashboard size={40} /> : <UserPlus size={40} />}
          </div>
          <h1 className="text-3xl font-extrabold mb-2 text-gray-900 dark:text-white">Admin Portal</h1>
          <p className="text-gray-500 dark:text-gray-400">
            {isLogin ? "Manage your clinic queue efficiently" : "Register your clinic and start managing patients"}
          </p>
        </motion.header>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-2xl border border-gray-100 dark:border-gray-700"
        >
          <form onSubmit={handleAuth} className="space-y-6">
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div 
                  key="register-fields"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-6 overflow-hidden"
                >
                  <Input 
                    label="Clinic Name" 
                    placeholder="Grand City Hospital" 
                    value={formData.clinicName}
                    onChange={(e) => setFormData({ ...formData, clinicName: e.target.value })}
                    required={!isLogin}
                    icon={Building}
                  />
                  <Input 
                    label="Full Name" 
                    placeholder="Dr. Smith" 
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required={!isLogin}
                    icon={Mail}
                  />
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                      Does this clinic have departments?
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, hasDepartments: true }))}
                        className={`py-3 rounded-xl border-2 font-bold transition-all ${
                          formData.hasDepartments
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, hasDepartments: false }))}
                        className={`py-3 rounded-xl border-2 font-bold transition-all ${
                          !formData.hasDepartments
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        No
                      </button>
                    </div>
                  </div>

                  {formData.hasDepartments && (
                    <div className="space-y-3">
                      {formData.departments.map((dept, idx) => (
                        <Input
                          key={`dept-${idx}`}
                          label={`Department ${idx + 1}`}
                          placeholder="e.g. Cardiology"
                          value={dept}
                          onChange={(e) => {
                            const next = [...formData.departments];
                            next[idx] = e.target.value;
                            setFormData((prev) => ({ ...prev, departments: next }));
                          }}
                          required={idx === 0}
                          icon={Building}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            departments: [...prev.departments, ''],
                          }))
                        }
                        className="w-full py-2.5 border border-dashed border-gray-300 dark:border-gray-600 rounded-xl text-sm font-bold text-gray-600 dark:text-gray-300 hover:border-primary hover:text-primary transition-colors"
                      >
                        Add More Department
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <Input 
              label="Email Address" 
              type="email" 
              placeholder="admin@clinic.com" 
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required={true}
              icon={Mail}
            />

            <Input 
              label="Password" 
              type="password" 
              placeholder="••••••••" 
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required={true}
              icon={Lock}
            />

            {error && <p className="text-sm text-red-500 bg-red-50 dark:bg-red-900/30 p-3 rounded-lg border border-red-100 dark:border-red-700">{error}</p>}

            <Button 
              type="submit" 
              variant="dark" 
              className="w-full h-14 text-lg"
              loading={loading}
            >
              {isLogin ? "Login Now" : "Register Clinic"}
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-700 text-center">
            <button 
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm font-semibold text-gray-600 dark:text-gray-400 hover:text-primary dark:hover:text-primary transition-colors uppercase tracking-widest"
            >
              {isLogin ? "Need to Register a Clinic?" : "Already Have an Account?"}
            </button>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default AdminAuth;
