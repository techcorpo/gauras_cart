'use client';
import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';

const ToastCtx = createContext(null);
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const show = useCallback((message, { position = 'bottom', duration = 2600 } = {}) => {
    clearTimeout(timer.current);
    setToast({ message, position });
    timer.current = setTimeout(() => setToast(null), duration);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {toast && (
        <div role="status" className={`fixed left-1/2 -translate-x-1/2 ${toast.position === 'top' ? 'top-5' : 'bottom-5'} z-[2000] w-max max-w-[calc(100%-2rem)] bg-[#163b2b] text-white px-4 py-3 rounded-lg text-sm shadow-xl`}>
          {toast.message}
        </div>
      )}
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);
