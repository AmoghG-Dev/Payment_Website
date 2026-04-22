// src/hooks/useTransactions.js
import { useState, useEffect, useCallback } from "react";
import api from "../api/axios";

const useTransactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination]     = useState({});
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState(null);

  const fetchTransactions = useCallback(async (page = 1, filters = {}) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page, limit: 10, ...filters });
      const { data } = await api.get(`/payment/transactions?${params}`);
      setTransactions(data.data);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load transactions");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  return { transactions, pagination, loading, error, refetch: fetchTransactions };
};

export default useTransactions;
