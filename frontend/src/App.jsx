import { useCallback, useEffect, useState } from 'react';
import { UIContext } from './context/UIContext';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import RiderLoginPage from './pages/RiderLoginPage';
import RiderRegisterPage from './pages/RiderRegisterPage';
import TrackOrderPage from './pages/TrackOrderPage';
import RiderDashboard from './pages/RiderDashboard';
import AdminDashboard from './pages/AdminDashboard';
import NotFoundPage from './pages/NotFoundPage';

const ROUTES = {
    '/': HomePage,
    '/login': LoginPage,
    '/register': RegisterPage,
    '/rider/login': RiderLoginPage,
    '/rider/register': RiderRegisterPage,
    '/track': TrackOrderPage,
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
    const [pathname, setPathname] = useState(() => window.location.pathname || '/');
    const [orderType, setOrderType] = useState('refill');
    const [trackerOpen, setTrackerOpen] = useState(() => window.location.hash === '#track');
    const [safetyModalOpen, setSafetyModalOpen] = useState(false);

    const navigate = useCallback((to) => {
        const [rawPath, hash] = to.split('#');
        const targetPath = rawPath || '/';
        const fullUrl = hash ? `${targetPath}#${hash}` : targetPath;

        if (`${window.location.pathname}${window.location.hash}` !== fullUrl) {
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

            const [rawPath] = href.split('#');
            const cleanPath = rawPath || '/';
            if (href.startsWith('/') && ROUTES[cleanPath]) {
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

    const PageComponent = ROUTES[pathname] || NotFoundPage;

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
            <PageComponent key={pathname} onNavigate={navigate} />
        </UIContext.Provider>
    );
}
