import { createContext, useCallback, useContext, useState } from 'react';

const TOKEN_KEY = 'gas_lagbe_token';
const USER_KEY = 'gas_lagbe_user';

const AuthContext = createContext(null);

function readStoredUser() {
    try {
        const raw = localStorage.getItem(USER_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function AuthProvider({ children }) {
    const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || null);
    const [user, setUser] = useState(() => readStoredUser());

    const login = useCallback((nextToken, nextUser) => {
        if (nextToken) {
            localStorage.setItem(TOKEN_KEY, nextToken);
            setToken(nextToken);
        }
        if (nextUser) {
            localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
            setUser(nextUser);
        }
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        setToken(null);
        setUser(null);
    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                isAuthenticated: Boolean(token && user),
                login,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
