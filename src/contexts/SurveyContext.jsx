// src/contexts/SurveyContext.jsx
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const SurveyCtx = createContext(null);

export function SurveyProvider({ children }) {
  const [selectedSurvey, setSelectedSurvey] = useState(null);

  useEffect(() => {
    const id = localStorage.getItem('activeSurveiId');
    const nama = localStorage.getItem('activeSurveiName');
    if (id) setSelectedSurvey({ id: Number(id), nama: nama || '' });
  }, []);

  const selectSurvey = (id, nama) => {
    localStorage.setItem('activeSurveiId', String(id));
    localStorage.setItem('activeSurveiName', nama || '');
    setSelectedSurvey({ id: Number(id), nama: nama || '' });
  };

  const clearSurvey = () => {
    localStorage.removeItem('activeSurveiId');
    localStorage.removeItem('activeSurveiName');
    setSelectedSurvey(null);
  };

  const value = useMemo(() => ({ selectedSurvey, selectSurvey, clearSurvey }), [selectedSurvey]);

  return <SurveyCtx.Provider value={value}>{children}</SurveyCtx.Provider>;
}

export function useSurvey() {
  const ctx = useContext(SurveyCtx);
  if (!ctx) throw new Error('useSurvey must be used within <SurveyProvider>');
  return ctx;
}
