
const BASE = '/api';
const TOKEN_KEY = 'lapanganku_token';

function getHeaders(isJson = false) {
  const headers = {};
  const token = localStorage.getItem(TOKEN_KEY);

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (isJson) {
    headers['Content-Type'] = 'application/json';
  }

  return headers;
}

// REQUEST JSON
async function request(method, path, body) {
  const isFormData = body instanceof FormData;

  const opts = {
    method,
    credentials: 'include',
    headers: getHeaders(body !== undefined && !isFormData),
  };

  if (body !== undefined) {
    opts.body = isFormData ? body : JSON.stringify(body);
  }

  let res;

  try {
    res = await fetch(BASE + path, opts);
  } catch {
    throw new Error(
      'Tidak dapat terhubung ke server. Pastikan backend berjalan.'
    );
  }

  let data = null;

  try {
    data = await res.json();
  } catch {
    // Respons bukan JSON
  }

  if (!res.ok) {
    const err = new Error(
      data?.message || 'Terjadi kesalahan. Coba lagi.'
    );

    err.status = res.status;
    err.data = data;

    throw err;
  }

  return data;
}

// DOWNLOAD FILE
async function download(path) {
  let res;

  try {
    res = await fetch(BASE + path, {
      method: 'GET',
      credentials: 'include',
      headers: getHeaders(),
    });
  } catch {
    throw new Error(
      'Tidak dapat terhubung ke server. Pastikan backend berjalan.'
    );
  }

  if (!res.ok) {
    let data = null;

    try {
      data = await res.json();
    } catch {
      // Respons bukan JSON
    }

    const err = new Error(
      data?.message || 'Gagal mengunduh file.'
    );

    err.status = res.status;
    err.data = data;

    throw err;
  }

  return await res.blob();
}

// API METHODS
export const api = {
  get: (path) => request('GET', path),

  post: (path, body) =>
    request('POST', path, body ?? {}),

  put: (path, body) =>
    request('PUT', path, body ?? {}),

  patch: (path, body) =>
    request('PATCH', path, body),

  del: (path) =>
    request('DELETE', path),

  download,
};

// QUERY STRING
export function qs(params) {
  const s = new URLSearchParams();

  Object.entries(params).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined) {
      s.set(k, v);
    }
  });

  const str = s.toString();

  return str ? `?${str}` : '';
}
