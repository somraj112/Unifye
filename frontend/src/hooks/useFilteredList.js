import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

export default function useFilteredList(load, initialFilter, errorMessage) {
  // A refresh and a return to the same filter both need a fresh request.
  const [request, setRequest] = useState({ filter: initialFilter });
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function fetchList() {
      try {
        const items = await load(request.filter, { signal });
        if (!signal.aborted) setResult({ request, items });
      } catch {
        if (signal.aborted) return;
        toast.error(errorMessage);
        setResult({ request, items: [] });
      }
    }

    fetchList();
    return () => controller.abort();
  }, [request, load, errorMessage]);

  const loading = result?.request !== request;
  return {
    items: loading ? [] : result.items,
    loading,
    filter: request.filter,
    setFilter: filter => setRequest({ filter }),
    // A mutation may finish after the user has changed filters.
    refresh: () => setRequest(current => ({ ...current })),
  };
}
