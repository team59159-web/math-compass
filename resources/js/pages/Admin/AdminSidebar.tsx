import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

import { dashboard, logout as adminLogout } from '@/routes/admin';
import { index as categoriesIndex } from '@/routes/admin/categories';
import { index as competitionsIndex } from '@/routes/admin/competitions';
import { index as questionsIndex } from '@/routes/admin/questions';
import { index as settingsIndex } from '@/routes/admin/settings';

type ActivePage =
    | 'dashboard'
    | 'questions'
    | 'competitions'
    | 'categories'
    | 'settings';

type SidebarIconProps = {
    className?: string;
};

function SidebarIcon({
    children,
    className = 'h-5 w-5',
}: SidebarIconProps & { children: React.ReactNode }) {
    return (
        <svg
            aria-hidden="true"
            className={className}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
        >
            {children}
        </svg>
    );
}

function CompassLogo() {
    return (
        <svg
            aria-hidden="true"
            className="h-9 w-9"
            fill="none"
            viewBox="0 0 400 400"
            xmlns="http://www.w3.org/2000/svg"
        >
            <g
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="7"
            >
                <path d="M187 181 L143 294" />
                <path d="M213 181 L257 294" />
                <circle cx="200" cy="105" r="28" />
                <circle cx="200" cy="151" r="15" />
            </g>
        </svg>
    );
}

const menuItems = [
    {
        label: 'Dashboard',
        page: 'dashboard',
        route: dashboard.url(),
        icon: (
            <path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9Z" />
        ),
    },
    {
        label: 'Competitions',
        page: 'competitions',
        route: competitionsIndex.url(),
        icon: (
            <>
                <path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4Z" />
                <path d="M7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4" />
            </>
        ),
    },
    {
        label: 'Categories',
        page: 'categories',
        route: categoriesIndex.url(),
        icon: (
            <>
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
            </>
        ),
    },
    {
        label: 'Questions',
        page: 'questions',
        route: questionsIndex.url(),
        icon: (
            <>
                <circle cx="12" cy="12" r="9" />
                <path d="M9.7 9a2.4 2.4 0 1 1 3.7 2c-1.1.7-1.4 1.2-1.4 2.2M12 17h.01" />
            </>
        ),
    },

    // {
    //     label: 'Users',
    //     page: null,
    //     route: null,
    //     icon: (
    //         <>
    //             <circle cx="9" cy="8" r="3" />
    //             <path d="M3.5 20a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5.5M17 14a5 5 0 0 1 4 5" />
    //         </>
    //     ),
    // },
    
    {
        label: 'Settings',
        page: 'settings',
        route: settingsIndex.url(),
        icon: (
            <>
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6l-.1.1H10l-.1-.1a1.7 1.7 0 0 0-1-.6 1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1l-.1-.1V10l.1-.1a1.7 1.7 0 0 0 .6-1 1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6l.1-.1h3.8l.1.1a1.7 1.7 0 0 0 1 .6 1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 .6 1l.1.1v3.8l-.1.1a1.7 1.7 0 0 0-.6 1Z" />
            </>
        ),
    },
] as const;

function SidebarBrand() {
    return (
        <div className="sidebar-brand-lockup flex items-center gap-3">
            <div className="sidebar-logo flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-[#a7a5ff]">
                <CompassLogo />
            </div>
            <div className="sidebar-brand">
                <p className="sidebar-brand-name text-sm font-bold">
                    Maths Compass
                </p>
                <p className="sidebar-brand-subtitle text-[10px] text-white/55">
                    Admin Panel
                </p>
            </div>
        </div>
    );
}

function SidebarNavigation({
    activePage,
    onNavigate,
}: {
    activePage: ActivePage;
    onNavigate?: () => void;
}) {
    return (
        <nav className="sidebar-nav flex-1 space-y-2 px-3 py-5">
            {menuItems.map((item) => {
                const isActive = item.page === activePage;

                return (
                    <button
                        aria-current={isActive ? 'page' : undefined}
                        className={`sidebar-nav-item ui-button flex h-11 w-full items-center gap-3 rounded-lg px-4 text-left transition ${
                            isActive
                                ? 'bg-gradient-to-r from-[#5f55db] to-[#8a52e8] text-white shadow-lg shadow-indigo-900/20'
                                : 'text-white/70 hover:bg-white/10 hover:text-white'
                        }`}
                        key={item.label}
                        onClick={() => {
                            if (item.route) {
                                onNavigate?.();
                                router.visit(item.route);
                            }
                        }}
                        type="button"
                    >
                        <SidebarIcon className="sidebar-nav-icon h-5 w-5">
                            {item.icon}
                        </SidebarIcon>
                        <span className="sidebar-nav-label">{item.label}</span>
                        {item.label === 'Competitions' && (
                            <span className="sidebar-nav-chevron ml-auto text-lg">
                                ›
                            </span>
                        )}
                    </button>
                );
            })}
        </nav>
    );
}

function SidebarFooter({ onLogout }: { onLogout: () => void }) {
    return (
        <div className="sidebar-footer border-t border-white/10 p-4">
            <p className="sidebar-email mb-3 truncate text-xs text-white/55">
                admin@mathscompass.com
            </p>
            <button
                className="logout-button ui-button flex items-center gap-3 text-white/75 hover:text-white"
                onClick={onLogout}
                type="button"
            >
                <SidebarIcon className="logout-icon h-5 w-5">
                    <path d="M10 17l5-5-5-5M15 12H3M21 3v18" />
                </SidebarIcon>
                Logout
            </button>
        </div>
    );
}

export default function AdminSidebar({
    activePage,
}: {
    activePage: ActivePage;
}) {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    useEffect(() => {
        if (!isMobileMenuOpen) {
            return;
        }

        const previousOverflow = document.body.style.overflow;
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsMobileMenuOpen(false);
            }
        };

        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', closeOnEscape);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', closeOnEscape);
        };
    }, [isMobileMenuOpen]);

    const handleLogout = () => {
        setIsMobileMenuOpen(false);
        router.post(adminLogout.url(), {
            preserveScroll: true,
        });
    };

    return (
        <>
            <aside className="sidebar sticky top-0 hidden h-screen w-[220px] shrink-0 flex-col bg-[#171b55] text-white lg:flex">
                <div className="sidebar-header flex h-[86px] items-center border-b border-white/10 px-5">
                    <SidebarBrand />
                </div>
                <SidebarNavigation activePage={activePage} />
                <SidebarFooter onLogout={handleLogout} />
            </aside>

            <div className="admin-mobile-navigation w-full lg:hidden">
                <header className="admin-mobile-header sticky top-0 z-40 flex h-[70px] items-center justify-between border-b border-[#e7eaf5] bg-white/95 px-5 shadow-sm backdrop-blur-sm">
                    <SidebarBrand />
                    <button
                        aria-controls="admin-mobile-sidebar"
                        aria-expanded={isMobileMenuOpen}
                        aria-label={
                            isMobileMenuOpen
                                ? 'Close admin menu'
                                : 'Open admin menu'
                        }
                        className="admin-mobile-menu-button flex h-10 w-10 items-center justify-center rounded-xl border border-[#e0e3ef] text-[#59618d] transition hover:border-[#7557e8] hover:text-[#7557e8]"
                        onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
                        type="button"
                    >
                        <SidebarIcon className="h-5 w-5">
                            {isMobileMenuOpen ? (
                                <path d="m6 6 12 12M18 6 6 18" />
                            ) : (
                                <path d="M4 6h16M4 12h16M4 18h16" />
                            )}
                        </SidebarIcon>
                    </button>
                </header>

                {isMobileMenuOpen && (
                    <div className="admin-mobile-sidebar-overlay fixed inset-0 z-50 lg:hidden">
                        <button
                            aria-label="Close admin menu"
                            className="absolute inset-0 h-full w-full bg-[#0b103e]/55"
                            onClick={() => setIsMobileMenuOpen(false)}
                            type="button"
                        />
                        <aside
                            aria-label="Admin navigation"
                            aria-modal="true"
                            className="admin-mobile-sidebar relative z-10 flex h-full w-[min(280px,85vw)] flex-col bg-[#171b55] text-white shadow-2xl"
                            id="admin-mobile-sidebar"
                            role="dialog"
                        >
                            <div className="admin-mobile-sidebar-header flex h-[70px] shrink-0 items-center justify-between border-b border-white/10 px-5">
                                <p className="text-sm font-semibold">
                                    Admin Navigation
                                </p>
                                <button
                                    aria-label="Close admin menu"
                                    className="flex h-9 w-9 items-center justify-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    type="button"
                                >
                                    <SidebarIcon>
                                        <path d="m6 6 12 12M18 6 6 18" />
                                    </SidebarIcon>
                                </button>
                            </div>
                            <SidebarNavigation
                                activePage={activePage}
                                onNavigate={() => setIsMobileMenuOpen(false)}
                            />
                            <SidebarFooter onLogout={handleLogout} />
                        </aside>
                    </div>
                )}
            </div>
        </>
    );
}
