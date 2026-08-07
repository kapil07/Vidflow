import { useState, useEffect, useCallback } from 'react';
import { userApi } from '../api/apiClient';
import type { StorageInfo } from '../types';
import { useAuth } from '../context/AuthContext';

export function useStorageInfo() {
  const { isAuthenticated } = useAuth();
  const [storageInfo, setStorageInfo] = useState<StorageInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStorageInfo = useCallback(async () => {
    if (!isAuthenticated) {
      setStorageInfo(null);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await userApi.getStorageInfo();
      if (res.data) {
        setStorageInfo(res.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch storage info');
      console.error('Error fetching storage info:', err);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchStorageInfo();
  }, [fetchStorageInfo]);

  return { storageInfo, loading, error, refetch: fetchStorageInfo };
}
