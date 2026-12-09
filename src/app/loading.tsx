'use client';

import { motion } from 'framer-motion';

export default function Loading() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-white">
      <div className="text-center">
        <motion.div
          className="relative w-24 h-24 mx-auto mb-8"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          {/* Animated circles */}
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="absolute inset-0 rounded-full border"
              style={{ borderColor: '#0b0b0b' }}
              initial={{ scale: 0, opacity: 1 }}
              animate={{
                scale: [0, 1.5],
                opacity: [1, 0],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: i * 0.4,
                ease: 'easeOut',
              }}
            />
          ))}

          {/* Center circle */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-8 h-8 rounded-full" style={{ backgroundColor: '#dfff3d', border: '1px solid #0b0b0b' }} />
          </div>
        </motion.div>

        <motion.h2
          className="text-2xl mb-2"
          style={{ fontFamily: 'var(--font-hanken), system-ui, sans-serif', fontWeight: 400, letterSpacing: '-0.035em', color: '#0b0b0b' }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          Loading Microseasons
        </motion.h2>

        <motion.p
          className="text-sm"
          style={{ fontFamily: 'var(--font-plex-mono), ui-monospace, monospace', fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#5c5c5c' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          Preparing your calendar experience...
        </motion.p>
      </div>
    </div>
  );
}
