import { useCallback, useEffect, useState } from 'react';
import { UIContext } from './context/UIContext';
import { useAuth } from './context/AuthContext';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import RiderLoginPage from './pages/RiderLoginPage';
import RiderRegisterPage from './pages/RiderRegisterPage';
import TrackOrderPage from './pages/TrackOrderPage';
import RiderDashboard from './pages/RiderDashboard';
import AdminDashboard from './pages/AdminDashboard';
import UserDashboard from './pages/UserDashboard';
import ProductDetailsPage from './pages/ProductDetailsPage';
import NotFoundPage from './pages/NotFoundPage';

const ROUTES = {
    '/': HomePage,
    '/login': LoginPage,
    '/register': RegisterPage,
    '/rider/login': RiderLoginPage,
    '/rider/register': RiderRegisterPage,
    '/track': TrackOrderPage,
    '/dashboard': UserDashboard,
    '/rider': RiderDashboard,
    '/admin': AdminDashboard,
};

function scrollToId(id) {
    if (!id) return;
    requestAnimationFrame(() => {
        setTimeout(() => {
            const el = document.getElementById(id);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 40);
    });
}

export default function App() {
    const auth = useAuth();
    const [pathname, setPathname] = useState(() => window.location.pathname || '/');
    const [orderType, setOrderType] = useState('refill');
    const [trackerOpen, setTrackerOpen] = useState(() => window.location.hash === '#track');
    const [safetyModalOpen, setSafetyModalOpen] = useState(false);

    const navigate = useCallback((to) => {
        const [rawPathAndSearch, hash] = to.split('#');
        const [rawPath] = rawPathAndSearch.split('?');
        const targetPath = rawPath || '/';
        const fullUrl = hash ? `${rawPathAndSearch || '/'}#${hash}` : rawPathAndSearch || '/';

        if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== fullUrl) {
            window.history.pushState({}, '', fullUrl);
        }

        setPathname(targetPath);

        if (hash === 'track') {
            setTrackerOpen(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (hash) {
            scrollToId(hash);
        } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, []);

    const openTracker = useCallback(() => {
        setTrackerOpen(true);
        const targetUrl = `${window.location.pathname}#track`;
        if (`${window.location.pathname}${window.location.hash}` !== targetUrl) {
            window.history.pushState({}, '', targetUrl);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, []);

    const closeTracker = useCallback(() => {
        setTrackerOpen(false);
        if (window.location.hash === '#track') {
            window.history.replaceState({}, '', window.location.pathname || '/');
        }
    }, []);

    const toggleTracker = useCallback(() => {
        setTrackerOpen((prev) => {
            const next = !prev;
            if (next) {
                const targetUrl = `${window.location.pathname}#track`;
                if (`${window.location.pathname}${window.location.hash}` !== targetUrl) {
                    window.history.pushState({}, '', targetUrl);
                }
            } else if (window.location.hash === '#track') {
                window.history.replaceState({}, '', window.location.pathname || '/');
            }
            return next;
        });
    }, []);

    const goToCatalog = useCallback(
        (type) => {
            if (type) setOrderType(type);
            navigate('/#cylinders');
        },
        [navigate]
    );

    useEffect(() => {
        if (window.location.hash === '#cylinders') {
            scrollToId('cylinders');
        }

        const handlePopState = () => {
            setPathname(window.location.pathname || '/');
            setTrackerOpen(window.location.hash === '#track');
            if (window.location.hash === '#cylinders') {
                scrollToId('cylinders');
            }
        };

        const handleLinkClick = (e) => {
            if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
                return;
            }
            const anchor = e.target.closest('a[href]');
            if (!anchor) return;
            const href = anchor.getAttribute('href');
            if (!href) return;

            const [rawPathAndSearch] = href.split('#');
            const [rawPath] = rawPathAndSearch.split('?');
            const cleanPath = rawPath || '/';
            if (href.startsWith('/') && (ROUTES[cleanPath] || /^\/cylinders\/\d+$/.test(cleanPath))) {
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

    const cylinderMatch = pathname.match(/^\/cylinders\/(\d+)$/);
    const userRole = auth?.user?.role;
    const isAdminRoute = pathname === '/admin';
    const isRiderRoute = pathname === '/rider';
    const isDashboardRoute = pathname === '/dashboard';
    const isStorefront = pathname === '/' || /^\/cylinders\/\d+$/.test(pathname);

    const isUnauthorizedAdmin = isAdminRoute && userRole !== 'admin';
    const isUnauthorizedRider = isRiderRoute && userRole !== 'rider';
    const isUnauthorizedDashboard =
        isDashboardRoute && (!auth?.isAuthenticated || (userRole && userRole !== 'customer'));

    useEffect(() => {
        if (isUnauthorizedAdmin) {
            navigate(userRole === 'rider' ? '/rider' : auth?.isAuthenticated ? '/' : '/login');
            return;
        }
        if (isUnauthorizedRider) {
            navigate(userRole === 'admin' ? '/admin' : auth?.isAuthenticated ? '/' : '/rider/login');
            return;
        }
        if (isUnauthorizedDashboard) {
            navigate(userRole === 'admin' ? '/admin' : userRole === 'rider' ? '/rider' : '/login');
            return;
        }
        if (auth?.isAuthenticated && userRole && userRole !== 'customer' && isStorefront) {
            if (userRole === 'admin') navigate('/admin');
            else if (userRole === 'rider') navigate('/rider');
        }
    }, [
        auth?.isAuthenticated,
        userRole,
        isStorefront,
        isUnauthorizedAdmin,
        isUnauthorizedRider,
        isUnauthorizedDashboard,
        navigate,
    ]);

    if (isUnauthorizedAdmin || isUnauthorizedRider || isUnauthorizedDashboard) {
        return null;
    }

    const PageComponent = ROUTES[pathname] || (cylinderMatch ? ProductDetailsPage : NotFoundPage);

    return (
        <UIContext.Provider
            value={{
                pathname,
                navigate,
                orderType,
                setOrderType,
                trackerOpen,
                openTracker,
                closeTracker,
                toggleTracker,
                safetyModalOpen,
                setSafetyModalOpen,
                goToCatalog,
            }}
        >
            <PageComponent
                key={pathname}
                onNavigate={navigate}
                {...(cylinderMatch ? { cylinderId: cylinderMatch[1] } : {})}
            />
        </UIContext.Provider>
    );
}
