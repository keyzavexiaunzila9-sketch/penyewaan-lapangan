// true = login/daftar pura-pura (tanpa backend). Atur lewat .env.development
export const MOCK_AUTH = import.meta.env.VITE_MOCK_AUTH === 'true';

console.log('MOCK AUTH:', MOCK_AUTH);