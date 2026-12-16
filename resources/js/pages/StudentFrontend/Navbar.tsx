import { Link, usePage } from '@inertiajs/react';
import { useState } from 'react';

import { competitions, home, practice } from '@/routes';
import CompassLogo from './CompassLogo';

const navigationItems = [
    { label: 'Home', href: home.url() },
    { label: 'Competitions', href: competitions.url() },
    { label: 'Practice', href: practice.url() },
] as const;

function NavIcon({ children }: { children: React.ReactNode }) {
    return (
        <svg
            aria-hidden="true"
            className="h-5 w-5"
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

export default function Navbar() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const currentPath = usePage().url.split('?')[0];

    return (
        <header className="student-navbar sticky top-0 z-50 border-b border-[#D8C8D9] bg-[#FAF6EF] text-[#211B2D]">
            <div className="student-navbar-container mx-auto flex h-[68px] max-w-7xl items-center justify-between px-5 sm:px-8">
                <a
                    aria-label="Maths Compass home"
                    className="student-brand flex items-center gap-3"
                    href={home.url()}
                >
                    <span className="student-brand-logo flex h-12 w-12 items-center justify-center rounded-full border border-[#713D78] text-[#713D78]">
                        <CompassLogo className="h-9 w-9" />
                    </span>
                    <span className="student-brand-name text-xl leading-none font-bold text-[#211B2D]">
                        Maths
                        <span className="block text-[#713D78]">Compass</span>
                    </span>
                </a>

                <nav
                    aria-label="Primary navigation"
                    className="student-desktop-navigation hidden items-center gap-2 lg:flex"
                >
                    {navigationItems.map((item, index) => {
                        const className = `student-nav-link flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${
                            item.href === currentPath
                                ? 'bg-[#EFE7F0] text-[#713D78]'
                                : 'text-[#211B2D] hover:bg-[#F0E7F1] hover:text-[#4B354F]'
                        }`;
                        const content = (
                            <>
                                {index === 0 && (
                                    <NavIcon>
                                        <path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9Z" />
                                    </NavIcon>
                                )}
                                {index === 1 && (
                                    <NavIcon>
                                        <path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4Z" />
                                        <path d="M7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4" />
                                    </NavIcon>
                                )}
                                {index === 2 && (
                                    <NavIcon>
                                        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5v-16ZM20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5v-16Z" />
                                    </NavIcon>
                                )}
                                {index === 3 && (
                                    <NavIcon>
                                        <circle cx="12" cy="12" r="9" />
                                        <path d="m10 8 6 4-6 4V8Z" />
                                    </NavIcon>
                                )}
                                {item.label}
                            </>
                        );

                        return item.href.startsWith('#') ? (
                            <a
                                className={className}
                                href={item.href}
                                key={item.label}
                            >
                                {content}
                            </a>
                        ) : (
                            <Link
                                className={className}
                                href={item.href}
                                key={item.label}
                            >
                                {content}
                            </Link>
                        );
                    })}
                </nav>

                <div className="student-navbar-actions flex items-center gap-3">
                    <Link
                        className="student-start-practice hidden h-11 items-center rounded-lg bg-[#713D78] px-5 text-sm font-semibold text-white transition hover:bg-[#5F3265] sm:flex"
                        href={competitions.url()}
                    >
                        Start Practice →
                    </Link>
                    <button
                        aria-expanded={isMenuOpen}
                        aria-label="Toggle navigation menu"
                        className="student-menu-button flex h-10 w-10 items-center justify-center rounded-lg border border-[#D8C8D9] text-[#4B354F] lg:hidden"
                        onClick={() => setIsMenuOpen((open) => !open)}
                        type="button"
                    >
                        <NavIcon>
                            <path d="M4 6h16M4 12h16M4 18h16" />
                        </NavIcon>
                    </button>
                </div>
            </div>

            {isMenuOpen && (
                <nav
                    aria-label="Mobile navigation"
                    className="student-mobile-navigation border-t border-[#E6DCE7] bg-[#FAF6EF] px-5 py-4 lg:hidden"
                >
                    <div className="mx-auto flex max-w-7xl flex-col gap-2">
                        {navigationItems.map((item) =>
                            item.href.startsWith('#') ? (
                                <a
                                    className="student-mobile-nav-link rounded-lg px-4 py-3 text-sm font-semibold text-[#211B2D] hover:bg-[#F0E7F1] hover:text-[#713D78]"
                                    href={item.href}
                                    key={item.label}
                                    onClick={() => setIsMenuOpen(false)}
                                >
                                    {item.label}
                                </a>
                            ) : (
                                <Link
                                    className="student-mobile-nav-link rounded-lg px-4 py-3 text-sm font-semibold text-[#211B2D] hover:bg-[#F0E7F1] hover:text-[#713D78]"
                                    href={item.href}
                                    key={item.label}
                                    onClick={() => setIsMenuOpen(false)}
                                >
                                    {item.label}
                                </Link>
                            ),
                        )}
                        <Link
                            className="mt-2 flex h-11 items-center justify-center rounded-lg bg-[#713D78] px-5 text-sm font-semibold text-white hover:bg-[#5F3265]"
                            href={competitions.url()}
                            onClick={() => setIsMenuOpen(false)}
                        >
                            Start Practice →
                        </Link>
                    </div>
                </nav>
            )}
        </header>
    );
}
