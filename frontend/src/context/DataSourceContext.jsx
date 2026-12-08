import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import client from "../api/client";
import { setDataSourceValue } from "../api/dataSource";

const DataSourceContext = createContext(null);

export function DataSourceProvider({ children }) {
  // Always start on the original CSV data, on every page load.
  const [source, setSourceState] = useState("csv");
  const [available, setAvailable] = useState(["csv"]);

  useEffect(() => {
    let active = true;
    client
      .get("/sources")
      .then(({ data }) => {
        if (active && Array.isArray(data?.available) && data.available.length) {
          setAvailable(data.available);
        }
      })
      .catch(() => {
        /* backend offline or older version: keep only "csv" */
      });
    return () => {
      active = false;
    };
  }, []);

  const setSource = useCallback((value) => {
    const next = value === "scraped" ? "scraped" : "csv";
    setDataSourceValue(next);
    setSourceState(next);
  }, []);

  const value = useMemo(
    () => ({ source, setSource, available }),
    [source, setSource, available],
  );

  return (
    <DataSourceContext.Provider value={value}>
      {children}
    </DataSourceContext.Provider>
  );
}

export function useDataSource() {
  const ctx = useContext(DataSourceContext);
  if (!ctx) {
    throw new Error("useDataSource must be used inside <DataSourceProvider>");
  }
  return ctx;
}
