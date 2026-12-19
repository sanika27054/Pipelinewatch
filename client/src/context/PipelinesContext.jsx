import { createContext, useContext } from 'react';
import { api } from '../api/client';
import useFetch from '../hooks/useFetch';

const PipelinesContext = createContext(null);

export function PipelinesProvider({ children }) {
  const query = useFetch(api.listPipelines, []);
  return <PipelinesContext.Provider value={query}>{children}</PipelinesContext.Provider>;
}

export const usePipelines = () => useContext(PipelinesContext);
