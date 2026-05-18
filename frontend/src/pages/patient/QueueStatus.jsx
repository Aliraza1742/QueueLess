import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, ArrowRight, Bell, RefreshCw, CheckCircle } from 'lucide-react';
import { clinicService, notificationsService } from '../../services/api.js';
import { useQueue } from '../../context/QueueContext.jsx';
import { getSocket, joinTokenRoom, leaveTokenRoom } from '../../services/socket.js';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';

const QueueStatus = () => {
  const { tokenId } = useParams();
  const { tokenInfo } = useQueue();
  const [queueStatus, setQueueStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [patientAlert, setPatientAlert] = useState('');
  const notificationsSupported = typeof window !== 'undefined' && 'Notification' in window;
  const lastNotifiedRef = useRef({
    tokenCalled: false,
    nearTurnShown: false,
    nextShown: false,
    turnShown: false,
  });

  const canNotify = notificationsSupported && Notification.permission === 'granted';

  const notifyOnce = useCallback((key, title, options) => {
    if (!canNotify) return;
    if (lastNotifiedRef.current[key]) return;
    lastNotifiedRef.current[key] = true;
    // eslint-disable-next-line no-new
    new Notification(title, options);
  }, [canNotify]);

  const showInlineAlert = useCallback((message) => {
    setPatientAlert(message);
    setTimeout(() => {
      setPatientAlert((current) => (current === message ? '' : current));
    }, 6000);
  }, []);

  const fetchStatus = useCallback(async () => {
    if (!tokenId) return;
    try {
      setError('');
      const data = await clinicService.getQueueStatus(tokenId);
      setQueueStatus(data);
    } catch (err) {
      setError(err.message || 'Failed to load queue status');
    }
  }, [tokenId]);

  useEffect(() => {
    const initialFetchTimer = setTimeout(() => {
      fetchStatus();
    }, 0);
    const interval = setInterval(fetchStatus, 10000);
    return () => {
      clearTimeout(initialFetchTimer);
      clearInterval(interval);
    };
  }, [fetchStatus]);

  useEffect(() => {
    if (!tokenId) return;
    lastNotifiedRef.current = {
      tokenCalled: false,
      nearTurnShown: false,
      nextShown: false,
      turnShown: false,
    };
    const socket = getSocket();

    const ensureTokenRoom = () => {
      joinTokenRoom(tokenId);
    };

    ensureTokenRoom();

    const handleQueueUpdate = (payload) => {
      if (payload?.tokenId && String(payload.tokenId) !== String(tokenId)) {
        return;
      }
      // If the backend explicitly tells this token it's being called, notify immediately.
      if (payload?.type === 'token_called') {
        showInlineAlert('It is your turn now. Please proceed to the counter.');
        notifyOnce('tokenCalled', 'QueueLess Alert', { body: 'It is your turn now.' });
      }
      fetchStatus();
    };
    socket.on('connect', ensureTokenRoom);
    socket.on('queue:updated', handleQueueUpdate);
    return () => {
      socket.off('connect', ensureTokenRoom);
      socket.off('queue:updated', handleQueueUpdate);
      leaveTokenRoom(tokenId);
    };
  }, [tokenId, fetchStatus, notifyOnce, showInlineAlert]);

  useEffect(() => {
    if (!queueStatus) return;
    if (!canNotify) return;

    if (queueStatus.status === 'calling') {
      showInlineAlert('It is your turn now. Please proceed to the counter.');
      notifyOnce('turnShown', 'QueueLess Alert', { body: 'It is your turn now.' });
      return;
    }

    if (queueStatus.peopleAhead >= 3 && queueStatus.peopleAhead <= 4) {
      showInlineAlert(`There are ${queueStatus.peopleAhead} patients ahead of you. Please head to the clinic soon.`);
      notifyOnce('nearTurnShown', 'QueueLess Alert', {
        body: `${queueStatus.peopleAhead} patients are ahead of you. Please start coming to the clinic.`,
      });
    }

    if (queueStatus.peopleAhead <= 1) {
      showInlineAlert('You are next in the queue. Please stay ready.');
      notifyOnce('nextShown', 'QueueLess Alert', { body: 'You are next in the queue.' });
    }
  }, [queueStatus, canNotify, notifyOnce, showInlineAlert]);

  const refreshStatus = async () => {
    setLoading(true);
    await fetchStatus();
    setLoading(false);
  };

  const requestNotifications = async () => {
    if (!notificationsSupported) {
      setError('This browser does not support notifications');
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setError('Notification permission was denied');
        return;
      }

      // Register service worker
      if (!('serviceWorker' in navigator)) {
        showInlineAlert('Notifications enabled (no service worker). Keep this page open to receive alerts.');
        return;
      }

      const registration = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;

      // Get VAPID public key from server
      const vapidKey = await notificationsService.getVapidPublicKey();

      // Helper to convert base64 to UInt8Array
      const urlBase64ToUint8Array = (base64String) => {
        const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
        const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);
        for (let i = 0; i < rawData.length; ++i) {
          outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
      };

      let subscription = null;
      if (vapidKey) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });
      } else {
        // Browser notifications without push subscription
        showInlineAlert('Notifications enabled. We will alert you while this page is open.');
        // eslint-disable-next-line no-new
        new Notification('QueueLess Notifications Enabled', {
          body: 'We will alert you when you are next or when it is your turn.',
        });
        return;
      }

      // Send subscription to server to associate with this token
      await notificationsService.subscribe(tokenId, subscription);
      showInlineAlert('Push notifications enabled. You will receive alerts even if this tab is closed.');
    } catch (err) {
      console.error('Failed to enable push notifications', err);
      setError(err.message || 'Failed to enable push notifications');
    }
  };

  const tokenNumber = queueStatus?.tokenNumber || tokenInfo?.tokenNumber || '--';
  const currentServing = queueStatus?.currentServing || 0;
  const peopleAhead = typeof queueStatus?.peopleAhead === 'number'
    ? queueStatus.peopleAhead
    : Math.max((Number(tokenInfo?.peopleAhead) || 0), 0);
  const estimatedWaitTime = queueStatus?.estimatedWaitTime || tokenInfo?.estimatedWaitTime || 'N/A';
  const isYourTurn = queueStatus?.status === 'calling';
  const progressDenominator = typeof tokenNumber === 'number' && tokenNumber > 0 ? tokenNumber : 1;
  const progressPercent = Math.min(100, Math.max(0, (currentServing / progressDenominator) * 100));

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen p-6 flex flex-col items-center relative"
    >
      <div className="w-full max-w-lg">
        <header className="flex justify-between items-center mb-8">
          <div className="flex flex-col">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Queue Status</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">{queueStatus?.clinicName || tokenInfo?.clinicName || 'City Medical Center'}</p>
          </div>
          <Button variant="ghost" onClick={refreshStatus} className={`p-2 rounded-full ${loading ? 'animate-spin' : ''}`}>
            <RefreshCw size={20} />
          </Button>
        </header>
        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}
        {patientAlert && (
          <div className="mb-4 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary">
            {patientAlert}
          </div>
        )}

        <Card className="mb-6 p-5 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-2">
            What the patient will see on the phone
          </p>
          <p className="text-sm text-gray-700 dark:text-gray-300">
            This page is the live queue screen for the scanned phone. If notifications are enabled, the same device will alert the patient when they are next or when it is their turn.
          </p>
        </Card>

        {isYourTurn ? (
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="mb-8 p-8 bg-primary rounded-3xl text-white text-center shadow-2xl relative overflow-hidden"
          >
            <motion.div 
              animate={{ scale: [1, 1.2, 1] }} 
              transition={{ repeat: Infinity, duration: 2 }}
              className="absolute -top-10 -right-10 w-32 h-32 bg-white/20 rounded-full blur-3xl"
            />
            <CheckCircle size={48} className="mx-auto mb-4" />
            <h2 className="text-3xl font-extrabold mb-2 uppercase tracking-wider">It's Your Turn!</h2>
            <p className="text-primary-light mb-6">Please proceed to the counter immediately.</p>
            <div className="text-6xl font-black mb-4">#{tokenNumber}</div>
            <p className="text-primary-light text-sm">Showing your token at the desk</p>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Status Highlight */}
            <Card className="p-8 text-center bg-white dark:bg-gray-800 shadow-xl border-t-8 border-t-primary relative overflow-hidden dark:border-gray-700">
              <div className="flex flex-col items-center">
                <p className="text-gray-500 dark:text-gray-400 uppercase tracking-[0.2em] text-xs font-bold mb-4">Your Token Number</p>
                <div className="text-7xl font-black text-gray-900 dark:text-white mb-6">#{tokenNumber}</div>
                <div className="w-full h-2 bg-gray-100 dark:bg-gray-700 rounded-full mb-8 relative">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPercent}%` }}
                    className="absolute h-full bg-primary rounded-full"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4 w-full">
                  <div className="bg-gray-50 dark:bg-gray-900 rounded-2xl p-4 flex flex-col items-center">
                    <span className="text-gray-500 dark:text-gray-400 text-xs font-medium mb-1">Serving</span>
                    <span className="text-2xl font-bold text-gray-900 dark:text-white">{currentServing}</span>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-900 rounded-2xl p-4 flex flex-col items-center">
                    <span className="text-gray-500 dark:text-gray-400 text-xs font-medium mb-1">Ahead</span>
                    <span className="text-2xl font-bold text-primary">{peopleAhead}</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Wait Time Info */}
            <Card className="flex items-center space-x-4 p-5 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700">
              <div className="w-12 h-12 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-500 rounded-2xl flex items-center justify-center">
                <Clock size={24} />
              </div>
              <div className="flex-1">
                <p className="text-gray-500 dark:text-gray-400 text-sm">Estimated Wait Time</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white">{estimatedWaitTime}</p>
              </div>
              <Badge variant="warning">Approaching</Badge>
            </Card>

            {/* Notification Subscription */}
            <Card className="p-6 bg-black dark:bg-white text-white dark:text-black border-none shadow-lg">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-white/10 dark:bg-black/10 rounded-xl">
                  <Bell size={24} />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold">Get Notified on This Phone</h4>
                  <p className="text-gray-400 dark:text-gray-600 text-xs">Receive an alert when you are next or when it is your turn</p>
                </div>
                <Button
                  variant="outline"
                  onClick={requestNotifications}
                  className="border-white/20 dark:border-black/20 text-white dark:text-black hover:bg-white/10 dark:hover:bg-black/5 py-2 px-4 text-xs font-bold"
                >
                  {!notificationsSupported ? 'UNSUPPORTED' : (Notification.permission === 'granted' ? 'ENABLED' : 'ALLOW')}
                </Button>
              </div>
              {notificationsSupported && Notification.permission !== 'granted' && (
                <p className="mt-3 text-xs text-gray-400 dark:text-gray-600 font-semibold">
                  Tip: keep this page open or allow push notifications so the phone can alert you even if you switch apps. Some browsers require you to click “Allow” once.
                </p>
              )}
            </Card>
          </motion.div>
        )}

        <div className="mt-8 text-center">
          <Link to="/" className="text-primary font-bold flex items-center justify-center hover:underline">
            Leave Queue <ArrowRight size={16} className="ml-2" />
          </Link>
          <p className="mt-12 text-xs text-gray-500 dark:text-gray-400">
            Keep this screen open for live updates. You will be served based on your token order.
          </p>
        </div>
      </div>
    </motion.div>
  );
};

export default QueueStatus;
