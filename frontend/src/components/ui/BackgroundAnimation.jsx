import React from 'react';
import { motion } from 'framer-motion';

const BackgroundAnimation = () => {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-[-1] bg-gray-50 dark:bg-gray-950 transition-colors duration-700">
      
      {/* 
        Google Antigravity / Gemini inspired floating mesh gradient blobs. 
        We use varying durations and paths to make the motion feel organic and fluid. 
      */}

      {/* Primary Emerald/Teal Glow */}
      <motion.div
        animate={{
          x: [0, 100, -80, 0],
          y: [0, 80, -100, 0],
          scale: [1, 1.3, 0.8, 1],
          rotate: [0, 90, 180, 360]
        }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full 
                   mix-blend-multiply dark:mix-blend-screen filter blur-[100px] md:blur-[140px] 
                   opacity-40 dark:opacity-50 
                   bg-teal-400 dark:bg-teal-900/60"
      />

      {/* Deep Blue/Indigo Glow */}
      <motion.div
        animate={{
          x: [0, -120, 90, 0],
          y: [0, 100, -60, 0],
          scale: [1, 1.1, 0.9, 1],
          rotate: [360, 180, 90, 0]
        }}
        transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
        className="absolute top-[10%] -right-[15%] w-[45vw] h-[45vw] rounded-full 
                   mix-blend-multiply dark:mix-blend-screen filter blur-[100px] md:blur-[140px] 
                   opacity-50 dark:opacity-30 
                   bg-blue-200 dark:bg-indigo-900/50"
      />

      {/* Violet/Purple Glow */}
      <motion.div
        animate={{
          x: [0, 150, -150, 0],
          y: [0, -150, 120, 0],
          scale: [1, 1.4, 0.7, 1],
          rotate: [0, -90, -180, -360]
        }}
        transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
        className="absolute -bottom-[20%] left-[20%] w-[60vw] h-[60vw] rounded-full 
                   mix-blend-multiply dark:mix-blend-screen filter blur-[120px] md:blur-[160px] 
                   opacity-40 dark:opacity-20 
                   bg-purple-200 dark:bg-purple-900/40"
      />
      
      {/* Ambient center highlight to merge the aurora colors */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.1, 0.3, 0.1]
        }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-[30%] left-[30%] w-[40vw] h-[40vw] rounded-full 
                   mix-blend-overlay filter blur-[120px] 
                   opacity-30 dark:opacity-10 
                   bg-emerald-300 dark:bg-emerald-800"
      />
    </div>
  );
};

export default BackgroundAnimation;
