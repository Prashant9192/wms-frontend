const rawBaseUrl =
  (typeof __INJECTED_API_BASE_URL__ !== 'undefined' && __INJECTED_API_BASE_URL__) ||
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.REACT_APP_API_BASE_URL ||
  import.meta.env.API_BASE_URL ||
  'http://127.0.0.1:8000';

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');
