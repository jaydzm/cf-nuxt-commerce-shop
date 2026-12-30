const TOKEN_KEY = 'admin_token';

export const useAdmin = () => {
  const token = useState<string>('admin_token', () => process.client ? localStorage.getItem(TOKEN_KEY) || '' : '');

  const setToken = (t: string) => {
    token.value = t;
    if (process.client) {
      t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY);
    }
  };

  const auth = () => ({ Authorization: `Bearer ${token.value}` });

  return { token, setToken, auth };
};
