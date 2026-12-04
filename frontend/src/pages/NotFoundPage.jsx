import { AlertTriangle, Home } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function NotFoundPage({ onNavigate }) {
    return (
        <div className="min-h-screen flex flex-col bg-canvas dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
            <Navbar />

            <main className="flex-1 app-container w-full py-16 flex items-center justify-center">
                <div className="ui-card max-w-md w-full text-center p-7 space-y-4">
                    <div className="w-14 h-14 rounded-2xl bg-brand-soft dark:bg-orange-950/50 text-brand dark:text-orange-400 flex items-center justify-center mx-auto">
                        <AlertTriangle className="w-7 h-7" />
                    </div>
                    <div className="space-y-1.5">
                        <span className="badge-brand">৪০৪ • পেজ পাওয়া যায়নি</span>
                        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                            দুঃখিত, এই পেজটি খুঁজে পাওয়া যায়নি
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                            আপনি যে ঠিকানায় যেতে চাচ্ছেন তা হয়তো পরিবর্তন হয়েছে বা সঠিক নয়।
                        </p>
                    </div>
                    <a
                        href="/"
                        onClick={(e) => {
                            if (!onNavigate) return;
                            e.preventDefault();
                            onNavigate('/');
                        }}
                        className="btn-primary w-full text-sm"
                    >
                        <Home className="w-4 h-4" />
                        <span>হোমপেজে ফিরে যান</span>
                    </a>
                </div>
            </main>

            <Footer />
        </div>
    );
}
