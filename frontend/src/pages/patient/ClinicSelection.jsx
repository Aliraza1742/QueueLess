import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, ChevronRight, Stethoscope, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { clinicService } from '../../services/api.js';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import Badge from '../../components/ui/Badge.jsx';

const ClinicSelection = () => {
  const [clinics, setClinics] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    clinicService.getClinics().then(data => {
      setClinics(data);
      setLoading(false);
    });
  }, []);

  const filteredClinics = clinics.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.location.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen p-6 relative"
    >
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => navigate('/')}
          className="flex items-center text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft size={20} className="mr-2" /> Back
        </button>
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold mb-4 text-gray-900 dark:text-white">Find a Clinic</h1>
          <p className="text-gray-500 dark:text-gray-400">Select a clinic to join their digital queue.</p>
        </motion.div>

        <div className="mb-8 p-4 bg-white rounded-2xl border border-border shadow-sm flex items-center space-x-4">
          <Input 
            placeholder="Search clinic or location..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1"
            icon={Search}
          />
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-40 bg-gray-200 dark:bg-gray-800 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredClinics.map((clinic, idx) => (
              <motion.div
                key={clinic.id} 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                <Card 
                  className="flex flex-col group cursor-pointer hover:border-primary/40 border-l-4 border-l-primary h-full dark:bg-gray-800 dark:border-gray-700"
                  onClick={() => navigate(`/token/${clinic.id}`)}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 bg-primary/10 text-primary rounded-xl">
                      <Stethoscope size={24} />
                    </div>
                    <Badge variant="success">Open</Badge>
                  </div>
                  
                  <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white group-hover:text-primary transition-colors">
                    {clinic.name}
                  </h3>
                  
                  <div className="flex items-center text-gray-500 dark:text-gray-400 text-sm mb-4">
                    <MapPin size={16} className="mr-1" />
                    {clinic.location}
                  </div>

                <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-100 dark:border-gray-700">
                  {clinic.department.map(dept => (
                    <span key={dept} className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-md mt-auto">
                      {dept}
                    </span>
                  ))}
                  <div className="ml-auto text-primary opacity-0 group-hover:opacity-100 transition-opacity flex items-center">
                    <ChevronRight size={20} />
                  </div>
                </div>
              </Card>
              </motion.div>
            ))}
          </div>
        )}

        {!loading && filteredClinics.length === 0 && (
          <div className="text-center py-20">
            <p className="text-gray-500 dark:text-gray-400 text-lg">No clinics found matching your search.</p>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default ClinicSelection;
