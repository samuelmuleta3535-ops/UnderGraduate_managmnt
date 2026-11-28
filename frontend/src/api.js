import axios from 'axios';
import { useCallback, useEffect, useState } from 'react';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('upms_token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e.response?.status === 401 && !e.config.url.includes('/auth/login')) {
      localStorage.removeItem('upms_token');
      localStorage.removeItem('upms_user');
      window.location.href = '/login';
    }
    return Promise.reject(e);
  }
);

export const errMsg = (e) => e?.response?.data?.message || e?.message || 'Something went wrong';

/** GET helper: const { data, loading, error, reload } = useFetch('/admin/users') */
export function useFetch(url, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    if (!url) { setLoading(false); return; }
    setLoading(true);
    try {
      const r = await api.get(url);
      setData(r.data);
      setError('');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line
  }, [url, ...deps]);
  useEffect(() => { reload(); }, [reload]);
  return { data, loading, error, reload };
}

export async function downloadTemplate(name) {
  const r = await api.get(`/common/templates/${name}`, { responseType: 'blob' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(r.data);
  a.download = `${name}_template.xlsx`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function downloadCSV(filename, rows) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [keys.join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function saveBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
export const downloadAttachment = async (id, filename) => {
  const r = await api.get(`/common/attachments/${id}`, { responseType: 'blob' });
  saveBlob(r.data, filename);
};
export const downloadBlobFrom = async (url, filename) => {
  const r = await api.get(url, { responseType: 'blob' });
  saveBlob(r.data, filename);
};

export const fmt = (d) => (d ? new Date(String(d).replace(' ', 'T')).toLocaleString() : '—');

export default api;
