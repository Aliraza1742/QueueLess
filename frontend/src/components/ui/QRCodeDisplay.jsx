import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download, Copy, Check, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import { systemService } from '../../services/api.js';

const QRCodeDisplay = ({ clinicId, clinicName }) => {
  const qrRef = useRef();
  const [copied, setCopied] = React.useState(false);
  const [runtimeInfo, setRuntimeInfo] = useState(null);
  const [runtimeError, setRuntimeError] = useState('');

  useEffect(() => {
    const loadRuntimeInfo = async () => {
      try {
        const data = await systemService.getRuntimeInfo();
        setRuntimeInfo(data);
      } catch (error) {
        setRuntimeError(error?.message || 'Could not detect a mobile-friendly URL automatically.');
      }
    };

    loadRuntimeInfo();
  }, []);

  const appBaseUrl = useMemo(() => {
    if (runtimeInfo?.lanAppUrl) return runtimeInfo.lanAppUrl;
    return window.location.origin;
  }, [runtimeInfo]);

  const qrValue = `${appBaseUrl.replace(/\/$/, '')}/token/${clinicId}`;
  const usingLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

  const handleDownload = () => {
    const element = qrRef.current.querySelector('canvas');
    const link = document.createElement('a');
    link.href = element.toDataURL('image/png');
    link.download = `${clinicName || 'clinic'}-qr-code.png`;
    link.click();
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(qrValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-sm border border-gray-100 dark:border-gray-700"
    >
      <div className="max-w-md mx-auto">
        <h3 className="text-lg font-black text-gray-900 dark:text-white mb-2">Patient Check-in QR Code</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Display this QR code at your clinic entrance. Patients can scan to instantly join the queue.
        </p>

        {usingLocalhost ? (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 space-y-2">
            <div className="flex items-start gap-2">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              <p>
                You opened the app on <strong>localhost</strong>. The QR code will use your computer&apos;s LAN address if it can be detected.
              </p>
            </div>
            {runtimeInfo?.lanAppUrl ? (
              <p className="font-semibold">Detected mobile URL: {runtimeInfo.lanAppUrl}</p>
            ) : (
              <p>
                No LAN address was detected automatically. Open the app using your computer&apos;s IP address on the same Wi-Fi network so mobile phones can reach it.
              </p>
            )}
            {runtimeError ? <p className="text-amber-700/80">{runtimeError}</p> : null}
          </div>
        ) : null}

        <div className="mb-6 rounded-2xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-900/40 p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-3">
            What happens after a scan
          </p>
          <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
            <div className="flex gap-3">
              <span className="shrink-0 w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs">1</span>
              <p>The QR code opens the clinic queue page on the patient&apos;s phone.</p>
            </div>
            <div className="flex gap-3">
              <span className="shrink-0 w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs">2</span>
              <p>The patient enters their name and phone number, then gets a token number.</p>
            </div>
            <div className="flex gap-3">
              <span className="shrink-0 w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs">3</span>
              <p>They can enable notifications so the phone alerts them when it is almost their turn.</p>
            </div>
          </div>
        </div>

        {/* QR Code Display */}
        <div
          ref={qrRef}
          className="flex justify-center p-6 bg-gray-50 dark:bg-gray-700 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-600 mb-6"
        >
          <QRCodeCanvas
            value={qrValue}
            size={250}
            bgColor="#ffffff"
            fgColor="#000000"
            level="H"
            includeMargin={true}
          />
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 dark:bg-blue-900/30 rounded-xl p-4 mb-6 border border-blue-200 dark:border-blue-700">
          <p className="text-xs text-blue-700 dark:text-blue-300 font-semibold">
            💡 <strong>Tip:</strong> Print this QR code and place it at your clinic entrance or waiting area.
          </p>
        </div>

        {/* Direct Link */}
        <div className="mb-6">
          <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
            Direct Link
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={qrValue}
              readOnly
              className="flex-1 px-3 py-2 text-xs bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-300 font-mono truncate"
            />
            <button
              onClick={handleCopyLink}
              className="px-3 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors flex items-center gap-1"
            >
              {copied ? (
                <Check size={16} className="text-green-600" />
              ) : (
                <Copy size={16} className="text-gray-600 dark:text-gray-400" />
              )}
            </button>
          </div>
        </div>

        {/* Actions */}
        <button
          onClick={handleDownload}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary text-white font-bold rounded-xl hover:opacity-90 transition-opacity"
        >
          <Download size={18} />
          Download QR Code
        </button>
      </div>
    </motion.div>
  );
};

export default QRCodeDisplay;
