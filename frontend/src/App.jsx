import { useCallback, useEffect, useState } from 'react';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import RiderLoginPage from './pages/RiderLoginPage';
import RiderRegisterPage from './pages/RiderRegisterPage';

const ROUTES = {
    '/': HomePage,
    '/login': LoginPage,
    '/register': RegisterPage,
    '/rider/login': RiderLoginPage,
    '/rider/register': RiderRegisterPage,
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

        const handleLinkClick = (e) => {
            if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
                return;
            }
            const anchor = e.target.closest('a[href]');
            if (!anchor) return;
            const href = anchor.getAttribute('href');
            if (href && ROUTES[href]) {
                e.preventDefault();
                navigate(href);
            }
        };

        window.addEventListener('popstate', handlePopState);
        document.addEventListener('click', handleLinkClick);
        return () => {
            window.removeEventListener('popstate', handlePopState);
            document.removeEventListener('click', handleLinkClick);
        };
    }, [navigate]);

    const PageComponent = ROUTES[pathname] || HomePage;
    return <PageComponent key={pathname} onNavigate={navigate} />;
}
