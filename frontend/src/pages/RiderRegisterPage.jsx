import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AuthForm from '../components/AuthForm';

export default function RiderRegisterPage({ onNavigate }) {
    return (
        <div className="min-h-screen flex flex-col bg-canvas dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
            <Navbar onQuickRefill={() => onNavigate?.('/')} />
            <main className="flex-1 app-container w-full py-10 flex items-center justify-center">
                <AuthForm mode="register" role="rider" onNavigate={onNavigate} />
            </main>
            <Footer />
        </div>
    );
}
