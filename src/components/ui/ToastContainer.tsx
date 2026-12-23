import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useData } from '../../context/DataContext';

const iconMap = {
  success: <CheckCircle2 className="h-4 w-4 text-[#20D6A2]" />,
  info: <Info className="h-4 w-4 text-[#00D4FF]" />,
  warning: <AlertTriangle className="h-4 w-4 text-[#FFB84D]" />,
  error: <AlertCircle className="h-4 w-4 text-[#F05252]" />,
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useData();

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 no-print">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="nexus-panel pointer-events-auto flex items-start gap-3 rounded-xl px-4 py-3 shadow-2xl"
          >
            <span className="mt-0.5 shrink-0">{iconMap[t.type]}</span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">{t.title}</p>
              {t.message && (
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {t.message}
                </p>
              )}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="rounded p-0.5 text-slate-400 transition-colors hover:text-slate-200"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
