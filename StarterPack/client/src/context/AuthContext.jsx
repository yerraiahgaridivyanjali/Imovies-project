import { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import api from '../services/api';
import { theatreService } from '../services/theatreService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [selectedCity, setSelectedCityState] = useState(
    () => localStorage.getItem('imovies_city') || 'All Cities'
  );
  const [cities, setCities] = useState(['Mumbai', 'Bengaluru', 'Hyderabad', 'Delhi']);
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const setSelectedCity = useCallback((city) => {
    setSelectedCityState(city);
    localStorage.setItem('imovies_city', city);
  }, []);

  const refreshCities = useCallback(async () => {
    try {
      const res = await theatreService.getCities();
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        setCities(res.data);
      }
    } catch {
      // Keep default cities silently if backend is offline during initial render
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      const storedToken = localStorage.getItem('token');
      if (storedToken) {
        try {
          const response = await api.get('/auth/me');
          setUser(response.data.data);
          localStorage.setItem('user', JSON.stringify(response.data.data));
        } catch {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
        }
      }
      await refreshCities();
      setLoading(false);
    };

    init();
  }, [refreshCities]);

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const { token, ...userData } = response.data.data;

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);

      return { success: true, user: userData };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed',
      };
    }
  };

  const register = async (name, email, password, phone = '', city = 'Mumbai') => {
    try {
      const response = await api.post('/auth/register', {
        name,
        email,
        password,
        phone,
        city,
      });
      const { token, ...userData } = response.data.data;

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);

      return { success: true, user: userData };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Registration failed',
      };
    }
  };

  const updateProfile = async (payload) => {
    try {
      const response = await api.put('/auth/profile', payload);
      const updatedUser = response.data.data;
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      return { success: true, user: updatedUser };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to update profile',
      };
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore logout endpoint errors
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        updateProfile,
        logout,
        selectedCity,
        setSelectedCity,
        cities,
        refreshCities,
        notify,
      }}
    >
      {children}

      {/* Global Toast Container */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
          {toasts.map((toast) => {
            const styles =
              toast.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-950/95 text-emerald-100'
                : toast.type === 'error'
                ? 'border-rose-500/40 bg-rose-950/95 text-rose-100'
                : 'border-violet-500/40 bg-slate-900/95 text-slate-100';
            const Icon =
              toast.type === 'success'
                ? CheckCircle2
                : toast.type === 'error'
                ? AlertCircle
                : Info;

            return (
              <div
                key={toast.id}
                className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-md transition-all ${styles}`}
              >
                <Icon size={18} className="mt-0.5 shrink-0" />
                <p className="text-sm font-medium flex-1 leading-snug">{toast.message}</p>
                <button
                  onClick={() => dismissToast(toast.id)}
                  className="text-slate-400 hover:text-white transition-colors"
                  aria-label="Close notification"
                >
                  <X size={15} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
