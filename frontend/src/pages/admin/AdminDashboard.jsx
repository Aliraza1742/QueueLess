import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, UserCheck, Clock, Bell, LogOut, Settings,
  Search, Trash2, ChevronRight, Moon, Sun, Phone,
  ToggleLeft, ToggleRight, Volume2, Globe, Shield, Save,
  AlertCircle, Check, History, Activity
} from 'lucide-react';
import { useQueue } from '../../context/QueueContext.jsx';
import { useNavigate } from 'react-router-dom';
import { queueAdminService } from '../../services/api.js';
import { getSocket, joinClinicRoom, leaveClinicRoom } from '../../services/socket.js';
import QRCodeDisplay from '../../components/ui/QRCodeDisplay.jsx';

const getNotificationPrefsKey = (clinicId) => `clinic_notification_prefs_${clinicId}`;

const loadNotificationPrefs = (clinicId) => {
  if (!clinicId) return { sound: true, push: false };
  try {
    const raw = localStorage.getItem(getNotificationPrefsKey(clinicId));
    if (!raw) return { sound: true, push: false };
    const parsed = JSON.parse(raw);
    return {
      sound: Boolean(parsed.sound),
      push: Boolean(parsed.push),
    };
  } catch (_err) {
    return { sound: true, push: false };
  }
};

const saveNotificationPrefs = (clinicId, prefs) => {
  if (!clinicId) return;
  localStorage.setItem(getNotificationPrefsKey(clinicId), JSON.stringify({
    sound: Boolean(prefs.sound),
    push: Boolean(prefs.push),
  }));
};

const requestBrowserNotificationPermission = async () => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    throw new Error('Push notifications are not supported in this browser.');
  }
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  const permission = await Notification.requestPermission();
  return permission;
};

const showBrowserNotification = (title, options) => {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  // eslint-disable-next-line no-new
  new Notification(title, options);
};

const playBeep = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = 880;
    g.gain.value = 0.08;
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    setTimeout(() => {
      o.stop();
      ctx.close();
    }, 180);
  } catch (_err) {
    // ignore
  }
};

// ─── Reusable Toggle ───────────────────────────────────────────────────────────
const Toggle = ({ enabled, onChange, label, description }) => (
  <div className="flex items-center justify-between py-4 border-b border-gray-100 dark:border-gray-700 last:border-0">
    <div className="flex-1 mr-4">
      <p className="font-semibold text-gray-900 dark:text-gray-100">{label}</p>
      {description && <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{description}</p>}
    </div>
    <button
      onClick={onChange}
      className={`relative w-14 h-7 rounded-full transition-all duration-300 focus:outline-none ${enabled ? 'bg-primary' : 'bg-gray-200 dark:bg-gray-600'}`}
    >
      <motion.span
        animate={{ x: enabled ? 28 : 4 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="absolute top-1 w-5 h-5 bg-white rounded-full shadow-md"
        style={{ left: 0 }}
      />
    </button>
  </div>
);

// ─── History Tab ───────────────────────────────────────────────────────────────
const HistoryTab = ({ clinicId }) => {
  const [history, setHistory] = useState([]);
  const [summary, setSummary] = useState({ totalServed: 0, avgWait: '0m', resolutionRate: '0%', activeDays: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      if (!clinicId) return;
      try {
        setLoading(true);
        const data = await queueAdminService.getHistory(clinicId);
        setSummary(data.summary);
        setHistory(data.days);
      } catch (err) {
        console.error('Failed to fetch history:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [clinicId]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
    >
      <div className="mb-8">
        <h2 className="text-3xl font-black text-gray-900 dark:text-white mb-2">Queue History</h2>
        <p className="text-gray-500 dark:text-gray-400">Past queue performance and statistics.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Served', value: String(summary.totalServed), icon: Users, color: 'text-primary' },
          { label: 'Avg Wait', value: summary.avgWait, icon: Clock, color: 'text-amber-500' },
          { label: 'Resolution Rate', value: summary.resolutionRate, icon: Check, color: 'text-green-500' },
          { label: 'Active Days', value: String(summary.activeDays), icon: Activity, color: 'text-blue-500' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4"
          >
            <div className={`p-3 bg-gray-50 dark:bg-gray-700 rounded-xl ${stat.color}`}>
              <stat.icon size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-wider">{stat.label}</p>
              <p className="text-2xl font-black text-gray-900 dark:text-white">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* History Table */}
      <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="p-6 border-b border-gray-100 dark:border-gray-700">
          <h3 className="font-black text-xl text-gray-900 dark:text-white">Daily Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100 dark:border-gray-700">
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Tokens</th>
                <th className="px-6 py-4">Avg Wait</th>
                <th className="px-6 py-4">Resolved</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-16 text-center text-gray-400 font-semibold">Loading history...</td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-16 text-center text-gray-400 font-semibold">No history yet. Tokens will appear here after patients join.</td>
                </tr>
              ) : (
                history.map((row, i) => (
                  <motion.tr
                    key={row.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.08 }}
                    className="border-b border-gray-50 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                  >
                    <td className="px-6 py-5 font-bold text-gray-900 dark:text-white">{row.date}</td>
                    <td className="px-6 py-5 text-gray-700 dark:text-gray-300">{row.tokens}</td>
                    <td className="px-6 py-5 text-amber-600 dark:text-amber-400 font-semibold">{row.avgWait}</td>
                    <td className="px-6 py-5">
                      <span className="px-3 py-1 text-xs font-bold bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 rounded-full">
                        {row.resolved}/{row.tokens}
                      </span>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
};

// ─── Settings Tab ──────────────────────────────────────────────────────────────
const SettingsTab = ({ clinicId, user, isDarkMode, toggleDarkMode }) => {
  const [notifications, setNotifications] = useState({ sound: true, push: false });
  const [queue, setQueue] = useState({ autoCall: false, maxQueue: 100, waitAlert: 15 });
  const [clinicForm, setClinicForm] = useState({
    name: '',
    contactNumber: '',
    address: '',
    workingHours: '',
  });
  const [clinicSettings, setClinicSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchClinic = async () => {
      if (!clinicId) return;
      try {
        setLoading(true);
        setError('');
        const clinic = await queueAdminService.getClinic(clinicId);
        setClinicForm({
          name: clinic.name || user?.clinicName || '',
          contactNumber: clinic.contactNumber || '',
          address: clinic.address || '',
          workingHours: clinic.workingHours || '',
        });
        setClinicSettings(clinic.settings || {});
        setQueue((prev) => ({
          ...prev,
          autoCall: Boolean(clinic.settings?.autoCallNext),
          maxQueue: clinic.settings?.maxQueueSize ?? 100,
          waitAlert: clinic.settings?.waitAlertThreshold ?? 15,
        }));
        setNotifications({
          sound: Boolean(clinic.settings?.soundAlerts),
          push: Boolean(clinic.settings?.pushNotifications),
        });

        // Keep a local copy for the live queue tab.
        saveNotificationPrefs(clinicId, {
          sound: Boolean(clinic.settings?.soundAlerts),
          push: Boolean(clinic.settings?.pushNotifications),
        });
      } catch (err) {
        setError(err.message || 'Failed to load clinic settings');
      } finally {
        setLoading(false);
      }
    };
    fetchClinic();
  }, [clinicId, user?.clinicName]);

  const handleSave = async () => {
    if (!clinicId) return;
    try {
      setError('');
      // If push is enabled, ensure we actually have permission.
      if (notifications.push) {
        const permission = await requestBrowserNotificationPermission();
        if (permission !== 'granted') {
          setNotifications((n) => ({ ...n, push: false }));
          throw new Error('Push notifications require permission. Please allow notifications in your browser.');
        }
      }

      await queueAdminService.updateClinicSettings(clinicId, {
        name: clinicForm.name,
        contactNumber: clinicForm.contactNumber,
        address: clinicForm.address,
        workingHours: clinicForm.workingHours,
        settings: {
          ...clinicSettings,
          autoCallNext: Boolean(queue.autoCall),
          maxQueueSize: Number(queue.maxQueue) || 100,
          waitAlertThreshold: Number(queue.waitAlert) || 15,
          soundAlerts: Boolean(notifications.sound),
          pushNotifications: Boolean(notifications.push),
        },
      });

      saveNotificationPrefs(clinicId, notifications);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err.message || 'Failed to save settings');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-black text-gray-900 dark:text-white mb-2">Settings</h2>
          <p className="text-gray-500 dark:text-gray-400">Customize your clinic management experience.</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleSave}
          className="flex items-center gap-2 px-6 py-3 bg-primary text-white font-bold rounded-xl shadow-lg shadow-primary/20 hover:bg-primary-dark transition-colors"
        >
          {saved ? <Check size={18} /> : <Save size={18} />}
          {saved ? 'Saved!' : 'Save Changes'}
        </motion.button>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-6 flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-2xl border border-red-200 dark:border-red-700"
          >
            <AlertCircle size={18} />
            <span className="font-semibold">{error}</span>
          </motion.div>
        )}
        {saved && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-6 flex items-center gap-3 p-4 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-2xl border border-green-200 dark:border-green-700"
          >
            <Check size={18} />
            <span className="font-semibold">Settings saved successfully!</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Appearance */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-gray-100 dark:bg-gray-700 rounded-xl">
              <Moon size={20} className="text-gray-700 dark:text-gray-300" />
            </div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white">Appearance</h3>
          </div>

          {/* Theme Selector */}
          <div className="flex gap-3 mb-4">
            <button
              onClick={() => isDarkMode && toggleDarkMode()}
              className={`flex-1 p-4 rounded-2xl border-2 transition-all font-bold text-sm flex flex-col items-center gap-2 ${!isDarkMode ? 'border-primary bg-primary/5 text-primary' : 'border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:border-gray-300'}`}
            >
              <Sun size={24} />
              Light Mode
            </button>
            <button
              onClick={() => !isDarkMode && toggleDarkMode()}
              className={`flex-1 p-4 rounded-2xl border-2 transition-all font-bold text-sm flex flex-col items-center gap-2 ${isDarkMode ? 'border-primary bg-primary/5 text-primary' : 'border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:border-gray-300'}`}
            >
              <Moon size={24} />
              Dark Mode
            </button>
          </div>
          <Toggle
            enabled={isDarkMode}
            onChange={toggleDarkMode}
            label="Dark Theme"
            description="Use dark background across the whole app"
          />
        </motion.div>

        {/* Notifications */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-gray-100 dark:bg-gray-700 rounded-xl">
              <Bell size={20} className="text-gray-700 dark:text-gray-300" />
            </div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white">Notifications</h3>
          </div>
          <Toggle
            enabled={notifications.sound}
            onChange={() => {
              const next = { ...notifications, sound: !notifications.sound };
              setNotifications(next);
              saveNotificationPrefs(clinicId, next);
            }}
            label="Sound Alerts"
            description="Play a short sound when a patient is called"
          />
          <div className="pb-4 border-b border-gray-100 dark:border-gray-700 -mt-1">
            <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold">
              Uses your device audio.
            </p>
          </div>

          <Toggle
            enabled={notifications.push}
            onChange={async () => {
              try {
                const turningOn = !notifications.push;
                if (turningOn) {
                  const permission = await requestBrowserNotificationPermission();
                  if (permission !== 'granted') {
                    setError('Notification permission was not granted. Please allow notifications in your browser settings.');
                    return;
                  }
                  showBrowserNotification('QueueLess Notifications Enabled', {
                    body: 'You will receive alerts when queue activity happens.',
                  });
                }
                const next = { ...notifications, push: turningOn };
                setNotifications(next);
                saveNotificationPrefs(clinicId, next);
              } catch (err) {
                setError(err.message || 'Failed to enable push notifications');
              }
            }}
            label="Push Notifications"
            description="Show a browser notification for important queue events"
          />
          <div className="pt-3 text-xs text-gray-500 dark:text-gray-400 font-semibold">
            Status: {'Notification' in window ? Notification.permission : 'unsupported'}
          </div>
        </motion.div>

        {/* Queue Management */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-gray-100 dark:bg-gray-700 rounded-xl">
              <Users size={20} className="text-gray-700 dark:text-gray-300" />
            </div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white">Queue Management</h3>
          </div>
          <Toggle enabled={queue.autoCall} onChange={() => setQueue(q => ({ ...q, autoCall: !q.autoCall }))} label="Auto-call Next" description="Automatically progress the queue when a patient is served" />
          <div className="py-4 border-b border-gray-100 dark:border-gray-700">
            <label className="block font-semibold text-gray-900 dark:text-gray-100 mb-2">Max Queue Size</label>
            <input
              type="number"
              value={queue.maxQueue}
              onChange={e => setQueue(q => ({ ...q, maxQueue: e.target.value }))}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="py-4">
            <label className="block font-semibold text-gray-900 dark:text-gray-100 mb-2">Wait Alert Threshold (minutes)</label>
            <input
              type="number"
              value={queue.waitAlert}
              onChange={e => setQueue(q => ({ ...q, waitAlert: e.target.value }))}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </motion.div>
 
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-red-50 dark:bg-red-900/30 rounded-xl">
              <AlertCircle size={20} className="text-red-500" />
            </div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white">Queue Reset</h3>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            Cancels all active tokens for today and starts a fresh queue.
          </p>
          <button
            onClick={async () => {
              try {
                await queueAdminService.resetQueue(clinicId);
                setSaved(true);
                setTimeout(() => setSaved(false), 2500);
              } catch (err) {
                setError(err.message || 'Failed to reset queue');
              }
            }}
            className="w-full px-4 py-3 rounded-xl border border-red-300 text-red-600 font-bold hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            Reset Today&apos;s Queue
          </button>
        </motion.div>

        {/* QR Code Display */}
        <QRCodeDisplay clinicId={clinicId} clinicName={user?.clinicName} />

        {/* Clinic Information */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 md:col-span-2"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-gray-100 dark:bg-gray-700 rounded-xl">
              <Globe size={20} className="text-gray-700 dark:text-gray-300" />
            </div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white">Clinic Information</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[['name', 'Clinic Name', 'City Dental Care'], ['contactNumber', 'Contact Number', '+92 300 0000000'], ['address', 'Address', '123 Main St, City'], ['workingHours', 'Working Hours', '9:00 AM - 5:00 PM']].map(([key, label, placeholder]) => (
              <div key={label}>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">{label}</label>
                <input
                  placeholder={placeholder}
                  value={clinicForm[key] || ''}
                  onChange={(e) => setClinicForm((prev) => ({ ...prev, [key]: e.target.value }))}
                  disabled={loading}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary placeholder-gray-400"
                />
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

// ─── Live Queue Tab ────────────────────────────────────────────────────────────
const LiveQueueTab = ({ clinicId }) => {
  const [tokens, setTokens] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyTokenId, setBusyTokenId] = useState(null);
  const [showDepartmentColumn, setShowDepartmentColumn] = useState(true);

  const fetchTokens = useCallback(async () => {
    if (!clinicId) return;
    try {
      setLoading(true);
      setError('');
      const data = await queueAdminService.getTokens(clinicId);
      setTokens(data);
    } catch (err) {
      setError(err.message || 'Failed to load tokens');
    } finally {
      setLoading(false);
    }
  }, [clinicId]);

  useEffect(() => {
    const fetchClinicMeta = async () => {
      if (!clinicId) return;
      try {
        const clinic = await queueAdminService.getClinic(clinicId);
        setShowDepartmentColumn((clinic.departments || []).length > 0);
      } catch (_err) {
        setShowDepartmentColumn(true);
      }
    };
    fetchClinicMeta();
  }, [clinicId]);

  useEffect(() => {
    if (!clinicId) return;
    joinClinicRoom(clinicId);
    const socket = getSocket();
    const handleQueueUpdate = (payload) => {
      const prefs = loadNotificationPrefs(clinicId);
      // Trigger notifications for key events.
      if (payload?.type === 'token_called') {
        if (prefs.sound) playBeep();
        if (prefs.push) {
          showBrowserNotification('Now calling next patient', {
            body: payload?.tokenNumber ? `Token #${payload.tokenNumber} is being called.` : 'A patient is being called.',
          });
        }
      }
      if (payload?.type === 'token_created' && prefs.push) {
        showBrowserNotification('New patient joined the queue', {
          body: payload?.token?.number ? `Token #${payload.token.number} joined.` : 'A new token was created.',
        });
      }
      fetchTokens();
    };
    socket.on('queue:updated', handleQueueUpdate);

    fetchTokens();
    const interval = setInterval(fetchTokens, 15000);
    return () => {
      clearInterval(interval);
      socket.off('queue:updated', handleQueueUpdate);
      leaveClinicRoom(clinicId);
    };
  }, [clinicId, fetchTokens]);

  const callNext = async (id) => {
    try {
      setBusyTokenId(id);
      await queueAdminService.callToken(id);
      await fetchTokens();
    } catch (err) {
      setError(err.message || 'Failed to call token');
    } finally {
      setBusyTokenId(null);
    }
  };
  const removeToken = async (id) => {
    try {
      setBusyTokenId(id);
      await queueAdminService.removeToken(id);
      await fetchTokens();
    } catch (err) {
      setError(err.message || 'Failed to remove token');
    } finally {
      setBusyTokenId(null);
    }
  };
  const currentServing = tokens.find(t => t.status === 'calling');
  const filtered = tokens.filter(t => activeTab === 'all' || t.status === activeTab).filter(t => t.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-3xl font-black text-gray-900 dark:text-white mb-2">Live Queue</h2>
          <p className="text-gray-500 dark:text-gray-400">Real-time patient flow management.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-white dark:bg-gray-800 p-1.5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex">
            {['all', 'waiting', 'calling'].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === tab ? 'bg-black dark:bg-white text-white dark:text-black' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
              >{tab.toUpperCase()}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Serving Now', value: currentServing?.number || '--', bg: 'bg-primary', text: 'text-white', sub: 'text-white/70', icon: UserCheck },
          { label: 'In Queue', value: tokens.filter(t => t.status === 'waiting').length, bg: 'bg-white dark:bg-gray-800', text: 'text-gray-900 dark:text-white', sub: 'text-gray-500 dark:text-gray-400', icon: Users },
          { label: 'Avg Wait', value: '12m', bg: 'bg-white dark:bg-gray-800', text: 'text-gray-900 dark:text-white', sub: 'text-gray-500 dark:text-gray-400', icon: Clock },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
            className={`${s.bg} rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 flex items-center justify-between`}
          >
            <div>
              <p className={`text-xs font-bold uppercase tracking-widest mb-1 ${s.sub}`}>{s.label}</p>
              <p className={`text-4xl font-black ${s.text}`}>{s.value}</p>
            </div>
            <div className={`p-3 rounded-2xl ${s.bg === 'bg-primary' ? 'bg-white/20' : 'bg-gray-100 dark:bg-gray-700'}`}>
              <s.icon size={24} className={s.bg === 'bg-primary' ? 'text-white' : 'text-gray-600 dark:text-gray-300'} />
            </div>
          </motion.div>
        ))}
      </div>
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Search */}
      <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="p-5 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between bg-gray-50 dark:bg-gray-800">
          <h3 className="font-black text-xl text-gray-900 dark:text-white">Active Tokens</h3>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              placeholder="Search patient..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary placeholder-gray-400"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100 dark:border-gray-700">
                <th className="px-6 py-4">Token</th>
                <th className="px-6 py-4">Patient</th>
                {showDepartmentColumn && <th className="px-6 py-4">Dept</th>}
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={showDepartmentColumn ? 5 : 4} className="px-6 py-16 text-center text-gray-400 dark:text-gray-500 font-semibold">
                    Loading tokens...
                  </td>
                </tr>
              )}
              <AnimatePresence initial={false}>
                {!loading && filtered.map(token => (
                  <motion.tr key={token.id} layout
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className={`border-b border-gray-50 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${token.status === 'calling' ? 'bg-green-50 dark:bg-green-900/20' : ''}`}
                  >
                    <td className="px-6 py-5 font-black text-xl text-gray-900 dark:text-white">#{token.number}</td>
                    <td className="px-6 py-5">
                      <p className="font-bold text-gray-900 dark:text-white">{token.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Joined {token.time}</p>
                    </td>
                    {showDepartmentColumn && <td className="px-6 py-5 text-sm text-gray-600 dark:text-gray-300">{token.dept || '--'}</td>}
                    <td className="px-6 py-5">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${token.status === 'calling' ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}>
                        {token.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {token.status !== 'calling' && (
                          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                            onClick={() => callNext(token.id)}
                            disabled={busyTokenId === token.id}
                            className="px-4 py-2 text-xs font-bold border-2 border-primary text-primary hover:bg-primary hover:text-white rounded-xl transition-all"
                          >CALL NEXT</motion.button>
                        )}
                        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                          onClick={() => removeToken(token.id)}
                          disabled={busyTokenId === token.id}
                          className="p-2.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-xl transition-all"
                        >
                          <Trash2 size={18} />
                        </motion.button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={showDepartmentColumn ? 5 : 4} className="px-6 py-16 text-center text-gray-400 dark:text-gray-500 font-semibold">
                    No tokens found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
};

// ─── Admin Dashboard Shell ─────────────────────────────────────────────────────
const AdminDashboard = () => {
  const { user, logout, isDarkMode, toggleDarkMode } = useQueue();
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState('queue');
  const clinicId = user?.clinicId;

  const handleLogout = () => { logout(); navigate('/'); };

  const navItems = [
    { id: 'queue', label: 'Live Queue', icon: Users },
    { id: 'history', label: 'History', icon: History },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen flex flex-col md:flex-row relative"
    >
      {/* ── Sidebar ── */}
      <motion.aside
        initial={{ x: -60, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full md:w-72 bg-black text-white p-8 flex flex-row md:flex-col shadow-2xl md:min-h-screen"
      >
        {/* Logo */}
        <div className="mb-0 md:mb-12 flex-1 md:flex-none">
          <h1 className="text-2xl font-black tracking-tighter text-white">
            Queue<span className="text-primary">Less</span>
          </h1>
          <p className="text-gray-500 text-xs mt-1 uppercase tracking-widest font-bold hidden md:block">Admin Panel</p>
        </div>

        {/* Nav */}
        <nav className="flex flex-row md:flex-col flex-1 md:flex-none space-x-2 md:space-x-0 md:space-y-2 justify-end md:justify-start">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveNav(item.id)}
              className={`flex items-center gap-3 px-4 py-3 md:py-3.5 w-auto md:w-full rounded-2xl font-bold transition-all duration-200 ${activeNav === item.id ? 'bg-primary text-white shadow-lg shadow-primary/30' : 'text-gray-400 hover:text-white hover:bg-white/10'}`}
            >
              <item.icon size={20} />
              <span className="hidden md:inline">{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Footer */}
        <div className="hidden md:block mt-auto pt-8 border-t border-white/10">
          {/* Dark Mode Toggle */}
          <button
            onClick={toggleDarkMode}
            className="flex items-center gap-3 w-full px-4 py-3 mb-3 text-gray-400 hover:text-white hover:bg-white/10 rounded-2xl font-bold transition-all"
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            <span>{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          {/* User Info */}
          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-2xl mb-3">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center font-black text-white shrink-0">
              {(user?.name || 'A').charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-white truncate">{user?.name || 'Admin User'}</p>
              <p className="text-xs text-gray-400 truncate">{user?.clinicName || 'City Clinic'}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-2xl font-bold transition-all"
          >
            <LogOut size={20} /> Logout
          </button>
        </div>
      </motion.aside>

      {/* ── Main Content ── */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto relative z-10 transition-colors duration-300">
        <AnimatePresence mode="wait">
          {activeNav === 'queue' && <LiveQueueTab key="queue" clinicId={clinicId} />}
          {activeNav === 'history' && <HistoryTab key="history" clinicId={clinicId} />}
          {activeNav === 'settings' && <SettingsTab key="settings" clinicId={clinicId} user={user} isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />}
        </AnimatePresence>
      </main>
    </motion.div>
  );
};

export default AdminDashboard;
