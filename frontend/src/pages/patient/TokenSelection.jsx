import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { User, Phone, CheckCircle2, ArrowLeft, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { clinicService } from '../../services/api.js';
import { useQueue } from '../../context/QueueContext.jsx';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';

const TokenSelection = () => {
  const { clinicId } = useParams();
  const navigate = useNavigate();
  const { joinQueue } = useQueue();
  const [clinic, setClinic] = useState(null);
  const [formData, setFormData] = useState({ name: '', phone: '', department: '' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [tokenResult, setTokenResult] = useState(null);

  useEffect(() => {
    clinicService.getClinics().then(data => {
      const found = data.find(c => c.id === clinicId);
      setClinic(found);
      if (found?.department?.length) {
        setFormData((prev) => ({ ...prev, department: found.department[0] }));
      }
    });
  }, [clinicId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await clinicService.joinQueue(
        formData.name,
        formData.phone,
        clinicId,
        formData.department
      );
      setTokenResult(result);
      joinQueue(clinic, result);
      setSuccess(true);
      setTimeout(() => {
        navigate(`/status/${result.tokenId}`);
      }, 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!clinic) return <div className="p-20 text-center">Loading clinic...</div>;

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen p-6 flex flex-col items-center relative"
    >
      <div className="w-full max-w-lg">
        <button 
          onClick={() => navigate('/clinics')}
          className="flex items-center text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft size={20} className="mr-2" /> Back to Clinics
        </button>

        {success ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center text-center p-12 bg-white rounded-3xl shadow-xl border border-primary/20"
          >
            <div className="w-20 h-20 bg-green-100 text-primary rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 size={40} />
            </div>
            <h2 className="text-3xl font-extrabold mb-4 text-gray-900 dark:text-white">You're in the Queue!</h2>
            <div className="text-5xl font-black text-primary mb-6">#{tokenResult?.tokenNumber}</div>
            <p className="text-gray-600 dark:text-gray-400 mb-8">
              Registration successful. Redirecting you to the status page to track your turn.
            </p>
            <div className="flex items-center text-sm text-amber-600 bg-amber-50 px-4 py-2 rounded-lg">
              <Clock size={16} className="mr-2" />
              Estimated wait: {tokenResult?.estimatedWaitTime}
            </div>
          </motion.div>
        ) : (
          <>
            <div className="mb-6 rounded-2xl border border-primary/20 bg-primary/5 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2">Mobile flow</p>
              <p className="text-sm text-gray-700 dark:text-gray-300">
                Scan the QR code, fill in your details, and get a token on your phone. After that, keep the status page open or allow notifications so you do not miss your turn.
              </p>
            </div>

            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8"
            >
              <h1 className="text-3xl font-bold mb-2 text-gray-900 dark:text-white">Join the Queue</h1>
              <p className="text-gray-500 dark:text-gray-400">Joining queue for <span className="text-gray-900 dark:text-white font-semibold">{clinic.name}</span></p>
            </motion.div>

            <Card padding={true} className="p-8 shadow-xl dark:bg-gray-800 dark:border-gray-700">
              <form onSubmit={handleSubmit} className="space-y-6">
                <Input 
                  label="Full Name" 
                  placeholder="John Doe" 
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required={true}
                  icon={User}
                />
                
                <Input 
                  label="Phone Number" 
                  placeholder="+92 123 456789" 
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required={true}
                  icon={Phone}
                />

                {clinic.department?.length > 0 && (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 pl-1">
                      Select Department
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {clinic.department.map(dept => (
                        <button
                          key={dept}
                          type="button"
                          onClick={() => setFormData({ ...formData, department: dept })}
                          className={`
                            py-3 px-4 rounded-xl text-sm font-medium border transition-all duration-200
                            ${formData.department === dept
                              ? "bg-primary text-white border-primary shadow-md scale-105"
                              : "bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500"}
                          `}
                        >
                          {dept}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-4">
                  <Button 
                    type="submit" 
                    variant="primary" 
                    className="w-full h-14 text-lg"
                    loading={loading}
                  >
                    Generate Token
                  </Button>
                </div>
              </form>
            </Card>

            <p className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400">
              By joining, you can receive browser push notifications about your queue status on this phone.
            </p>
          </>
        )}
      </div>
    </motion.div>
  );
};

export default TokenSelection;
