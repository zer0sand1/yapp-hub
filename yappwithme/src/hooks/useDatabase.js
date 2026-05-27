import { useState, useEffect, useRef, useCallback } from 'react';
import initSqlJs from 'sql.js';

export function useDatabase() {
  const [db, setDb] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const retryCountRef = useRef(0);

  const doInit = useCallback(async () => {
    try {
      const SQL = await initSqlJs({
        locateFile: file => `/${file}`
      });

      const response = await fetch('/yappwithme.db');
      if (!response.ok) {
        throw new Error(`Failed to fetch database: ${response.status} ${response.statusText}`);
      }
      const buffer = await response.arrayBuffer();

      const database = new SQL.Database(new Uint8Array(buffer));

      setDb(database);
      setIsReady(true);
      setError(null);
      setIsRetrying(false);
    } catch (error) {
      console.error('Failed to initialize database:', error);
      setError(error.message);
      setIsReady(false);

      if (retryCountRef.current < 1) {
        retryCountRef.current += 1;
        setIsRetrying(true);
        setTimeout(() => {
          setIsRetrying(false);
          doInit();
        }, 3000);
      }
    }
  }, []);

  useEffect(() => {
    doInit();
  }, [doInit]);

  const query = useCallback((sql) => {
    if (!db) return [];
    try {
      return db.exec(sql);
    } catch (e) {
      console.error('Query error:', sql, e);
      return [];
    }
  }, [db]);

  const retry = useCallback(() => {
    retryCountRef.current = 0;
    setError(null);
    setIsRetrying(false);
    doInit();
  }, [doInit]);

  return { db, isReady, error, isRetrying, query, retry };
}
