import { Link } from '@inertiajs/react';

import { competitions, practice } from '@/routes';
import CompassLogo from './CompassLogo';

function FooterIcon({ children }: { children: React.ReactNode }) {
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

const quickLinks = [
    { label: 'Home', href: '#home' },
    { label: 'Practice', href: practice.url() },
    { label: 'Competitions', href: competitions.url() },
] as const;

const competitionLinks = [
    'Junior Maths Challenge',
    'Intermediate Maths Challenge',
    'Senior Maths Challenge',
] as const;

export default function Footer() {
    return (
        <footer className="student-footer bg-[#4B354F] text-white">
            <div className="student-footer-container mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-2 lg:grid-cols-[1.25fr_1fr_1fr]">
                <section className="student-footer-brand">
                    <div className="flex items-center gap-3">
                        <span className="student-brand-logo flex h-12 w-12 items-center justify-center rounded-full border border-[#713D78] bg-[#FAF6EF] text-[#713D78]">
                            <CompassLogo className="h-9 w-9" />
                        </span>
                        <span className="text-xl leading-none font-bold">
                            Maths
                            <span className="block text-white">
                                Compass
                            </span>
                        </span>
                    </div>
                    <p className="mt-5 max-w-sm text-sm leading-6 text-white/70">
                        An AI-powered maths competition platform that helps
                        students practise smarter and improve with smart
                        feedback.
                    </p>
                </section>

                <section className="student-footer-links">
                    <h2 className="text-base font-bold">Quick Links</h2>
                    <div className="mt-3 h-px w-full bg-white/25" />
                    <ul className="mt-5 flex flex-col gap-3 text-sm text-white/75">
                        {quickLinks.map((link) => (
                            <li key={link.label}>
                                <Link
                                    className="flex items-center gap-2 transition hover:text-white"
                                    href={link.href}
                                >
                                    <span aria-hidden="true">›</span>
                                    {link.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="student-footer-competitions">
                    <h2 className="text-base font-bold">Competitions</h2>
                    <div className="mt-3 h-px w-full bg-white/25" />
                    <ul className="mt-5 flex flex-col gap-3 text-sm text-white/75">
                        {competitionLinks.map((label) => (
                            <li key={label}>
                                <Link
                                    className="flex items-center gap-3 transition hover:text-white"
                                    href={competitions.url()}
                                >
                                    <FooterIcon>
                                        <path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4Z" />
                                    </FooterIcon>
                                    {label}
                                </Link>
                            </li>
                        ))}
                        <li>
                            <Link
                                className="flex items-center gap-3 transition hover:text-white"
                                href={competitions.url()}
                            >
                                <FooterIcon>
                                    <rect
                                        height="7"
                                        rx="1"
                                        width="7"
                                        x="3"
                                        y="3"
                                    />
                                    <rect
                                        height="7"
                                        rx="1"
                                        width="7"
                                        x="14"
                                        y="3"
                                    />
                                    <rect
                                        height="7"
                                        rx="1"
                                        width="7"
                                        x="3"
                                        y="14"
                                    />
                                    <rect
                                        height="7"
                                        rx="1"
                                        width="7"
                                        x="14"
                                        y="14"
                                    />
                                </FooterIcon>
                                View All Competitions
                            </Link>
                        </li>
                    </ul>
                </section>
            </div>

            <div className="student-footer-bottom border-t border-white/10">
                <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-5 text-xs text-white/65 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                    <p>© 2026 Maths Compass. All rights reserved.</p>

                    <div className="flex items-center gap-4">
                        {/* YouTube */}
                        <a
                            aria-label="YouTube"
                            className="hover:text-white"
                            href="#youtube"
                        >
                            <FooterIcon>
                                <rect height="14" rx="3" width="20" x="2" y="5" />
                                <path d="m10 9 5 3-5 3V9Z" />
                            </FooterIcon>
                        </a>

                        {/* Instagram */}
                        <a
                            aria-label="Instagram"
                            className="hover:text-white"
                            href="#instagram"
                        >
                            <FooterIcon>
                                <rect height="18" rx="5" width="18" x="3" y="3" />
                                <circle cx="12" cy="12" r="4" />
                                <circle cx="17.5" cy="6.5" r="1" />
                            </FooterIcon>
                        </a>

                        {/* TikTok */}
                        <a
                            aria-label="TikTok"
                            className="hover:text-white"
                            href="#tiktok"
                        >
                            <FooterIcon>
                                <path d="M14 3v12a4.5 4.5 0 1 1-4.5-4.5" />
                                <path d="M14 3c0 3.5 2.5 6 6 6" />
                            </FooterIcon>
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
