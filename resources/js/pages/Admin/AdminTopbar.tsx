import { router, usePage } from '@inertiajs/react';
import type { ChangeEvent } from 'react';
import { useEffect, useRef, useState } from 'react';

import { logout as adminLogout } from '@/routes/admin';

type IconProps = {
    className?: string;
};

function Icon({
    children,
    className = 'h-5 w-5',
}: IconProps & { children: React.ReactNode }) {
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

export default function AdminTopbar({
    placeholder,
    searchQuery,
    onSearchChange,
}: {
    placeholder: string;
    searchQuery: string;
    onSearchChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
    const { admin } = usePage().props;
    const avatarInitial = admin?.name.trim().charAt(0).toUpperCase() || 'A';
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const userMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isUserMenuOpen) {
            return;
        }

        const closeOnOutsideClick = (event: MouseEvent) => {
            if (
                event.target instanceof Node &&
                !userMenuRef.current?.contains(event.target)
            ) {
                setIsUserMenuOpen(false);
            }
        };
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsUserMenuOpen(false);
            }
        };

        document.addEventListener('mousedown', closeOnOutsideClick);
        document.addEventListener('keydown', closeOnEscape);

        return () => {
            document.removeEventListener('mousedown', closeOnOutsideClick);
            document.removeEventListener('keydown', closeOnEscape);
        };
    }, [isUserMenuOpen]);

    const handleLogout = () => {
        setIsUserMenuOpen(false);
        router.post(adminLogout.url(), {
            preserveScroll: true,
        });
    };

    return (
        <header className="topbar relative sticky top-[70px] z-30 hidden h-[70px] items-center justify-between border-b border-[#e7eaf5] bg-white/95 px-5 backdrop-blur-sm sm:flex sm:px-8 lg:top-0">
            <div className="topbar-left flex items-center gap-4">
                <div className="search-wrapper relative hidden sm:block">
                    <Icon className="search-icon pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9aa1b9]">
                        <circle cx="11" cy="11" r="7" />
                        <path d="m20 20-4-4" />
                    </Icon>
                    <input
                        aria-label={placeholder}
                        className="search-input h-10 w-[260px] rounded-xl border border-[#e0e3ef] bg-[#f8f9fd] pr-4 pl-10 text-sm outline-none focus:border-[#7557e8]"
                        onChange={onSearchChange}
                        placeholder={placeholder}
                        value={searchQuery}
                    />
                </div>
            </div>

            <div className="topbar-actions flex items-center gap-4">
                <button
                    aria-label="Notifications"
                    className="notification-button relative text-[#59618d]"
                    type="button"
                >
                    <Icon className="notification-icon h-5 w-5">
                        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
                    </Icon>
                    <span className="notification-dot absolute -top-1 -right-1 h-2 w-2 rounded-full bg-[#7557e8]" />
                </button>
                <div className="relative" ref={userMenuRef}>
                    <button
                        aria-expanded={isUserMenuOpen}
                        aria-haspopup="menu"
                        aria-label={
                            admin ? `${admin.name} account menu` : 'Admin menu'
                        }
                        className="user-avatar flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#6159de] to-[#8c55e8] text-sm font-bold text-white"
                        onClick={() => setIsUserMenuOpen((isOpen) => !isOpen)}
                        title={
                            admin ? `${admin.name} (${admin.email})` : 'Admin'
                        }
                        type="button"
                    >
                        {avatarInitial}
                    </button>
                    {isUserMenuOpen && (
                        <div
                            className="absolute right-0 z-50 mt-2 min-w-44 rounded-xl border border-[#e7eaf5] bg-white p-2 text-[#30365f] shadow-xl"
                            role="menu"
                        >
                            {admin && (
                                <div className="border-b border-[#e7eaf5] px-3 py-2">
                                    <p className="truncate text-sm font-semibold">
                                        {admin.name}
                                    </p>
                                    <p className="truncate text-xs text-[#7780a2]">
                                        {admin.email}
                                    </p>
                                </div>
                            )}
                            <button
                                className="mt-1 flex w-full items-center rounded-lg px-3 py-2 text-left text-sm text-red-600 transition hover:bg-red-50"
                                onClick={handleLogout}
                                role="menuitem"
                                type="button"
                            >
                                Logout
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
