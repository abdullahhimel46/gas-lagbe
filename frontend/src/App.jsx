import { useCallback, useEffect, useState } from 'react';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

const ROUTES = {
    '/': HomePage,
    '/login': LoginPage,
    '/register': RegisterPage,
};

export default function App() {
    const [pathname, setPathname] = useState(() => window.location.pathname || '/');

    const navigate = useCallback((to) => {
        if (to === window.location.pathname) return;
        window.history.pushState({}, '', to);
        setPathname(to);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, []);

    useEffect(() => {
        const handlePopState = () => {
            setPathname(window.location.pathname || '/');
        };
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    const PageComponent = ROUTES[pathname] || HomePage;
    return <PageComponent onNavigate={navigate} />;
}
