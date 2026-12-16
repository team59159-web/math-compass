import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';

import { practice } from '@/routes';

import Footer from './Footer';
import Navbar from './Navbar';

type CompetitionCategory = {
    id: number;
    name: string;
};

type Competition = {
    id: number;
    name: string;
    categories: CompetitionCategory[];
};

type CompetitionsPageProps = {
    competitions: Competition[];
};

const categoryIconStyles = [
    'bg-[#EFE7F0] text-[#713D78]',
    'bg-[#EFE7F0] text-[#713D78]',
    'bg-[#EFE7F0] text-[#713D78]',
    'bg-[#EFE7F0] text-[#713D78]',
] as const;

function getCategoryIcon(categoryName: string): string {
    const name = categoryName.toLowerCase();

    if (name.includes('number')) {
        return '123';
    }

    if (name.includes('algebra')) {
        return 'x²';
    }

    if (name.includes('geometry')) {
        return '△';
    }

    if (name.includes('probability')) {
        return '%';
    }

    return categoryName.slice(0, 1).toUpperCase();
}

function TrophyIcon({ className }: { className: string }) {
    return (
        <svg
            aria-hidden="true"
            className={className}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.6"
        >
            <path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4Z" />
            <path d="M7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4" />
            <path d="m12 5 1 2h2l-1.6 1.3.6 2.2L12 9.2 10 10.5l.6-2.2L9 7h2l1-2Z" />
        </svg>
    );
}

function SparkleIcon() {
    return (
        <svg
            aria-hidden="true"
            className="h-5 w-5 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.6"
        >
            <path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5L12 3Z" />
            <path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z" />
        </svg>
    );
}

export default function Competitions({ competitions }: CompetitionsPageProps) {
    const [selectedCompetitionId, setSelectedCompetitionId] = useState<
        number | null
    >(competitions[0]?.id ?? null);
    const selectedCompetition =
        competitions.find(
            (competition) => competition.id === selectedCompetitionId,
        ) ?? null;

    return (
        <>
            <Head title="Competitions" />
            <div className="student-competitions-page flex min-h-screen flex-col bg-[#FAF6EF] text-[#211B2D]">
                <Navbar />
                <main className="student-competitions-main ui-page-padding flex-1">
                    <div className="student-competitions-container ui-section-gap mx-auto flex max-w-7xl flex-col">
                        <header className="student-competitions-hero flex items-center justify-between gap-5 rounded-xl border border-[#E3D7E4] bg-[#EFE7F0] px-5 py-5 text-[#211B2D] sm:px-8 sm:py-7">
                            <div className="student-competitions-hero-copy">
                                <p className="text-[14px] font-medium tracking-wide text-[#713D78]">
                                    YOUR LEARNING JOURNEY
                                </p>
                                <h1 className="student-competitions-title ui-heading mt-2 text-[#211B2D]">
                                    Find your next challenge.
                                </h1>
                                <p className="student-competitions-description ui-subheading mt-1 text-[#504953]">
                                    Choose a competition and start practising at
                                    your own pace.
                                </p>
                            </div>
                            <span className="student-competitions-hero-icon flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/70 text-[#713D78] sm:h-16 sm:w-16">
                                <TrophyIcon className="h-9 w-9" />
                            </span>
                        </header>

                        <div className="student-competitions-layout grid gap-4 min-[560px]:grid-cols-[minmax(180px,0.65fr)_minmax(0,1fr)]">
                            <div className="student-competitions-sidebar-column flex flex-col gap-4">
                                <aside className="student-competitions-sidebar self-start rounded-2xl border border-[#e5e8f3] bg-white p-4 shadow-[0_10px_35px_rgba(55,63,112,0.07)] sm:p-5">
                                    <h2 className="student-competitions-sidebar-title ui-section-heading px-1 text-[#222956]">
                                        Competitions
                                    </h2>
                                    {competitions.length > 0 ? (
                                        <div
                                            aria-label="Available competitions"
                                            className="student-competitions-list mt-2 flex flex-col gap-1"
                                        >
                                            {competitions.map((competition) => {
                                                const isSelected =
                                                    competition.id ===
                                                    selectedCompetition?.id;

                                                return (
                                                    <button
                                                        aria-pressed={
                                                            isSelected
                                                        }
                                                        className={`student-competition-option flex min-h-9 w-full items-center gap-2 rounded-lg border px-2 text-left text-xs transition ${
                                                            isSelected
                                                                ? 'border-[#a48cf4] bg-[#f0ecff] text-[#7557e8]'
                                                                : 'border-transparent text-[#30365f] hover:bg-[#f7f6fc]'
                                                        }`}
                                                        key={competition.id}
                                                        onClick={() =>
                                                            setSelectedCompetitionId(
                                                                competition.id,
                                                            )
                                                        }
                                                        type="button"
                                                    >
                                                        <TrophyIcon className="h-4 w-4 shrink-0" />
                                                        <span className="student-competition-name min-w-0 flex-1 truncate">
                                                            {competition.name}
                                                        </span>
                                                        <svg
                                                            aria-hidden="true"
                                                            className="h-4 w-4 shrink-0"
                                                            fill="none"
                                                            viewBox="0 0 24 24"
                                                            stroke="currentColor"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth="2"
                                                        >
                                                            <path d="m9 18 6-6-6-6" />
                                                        </svg>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <p className="student-competitions-empty-list mt-3 rounded-xl bg-[#f7f6fc] px-3 py-4 text-xs leading-5 text-[#7780a2]">
                                            No active competitions are available
                                            yet.
                                        </p>
                                    )}
                                </aside>

                                <aside className="student-competitions-ai-note flex items-center gap-3 rounded-2xl bg-[#ebe7ff] px-5 py-4 text-[#7557e8]">
                                    <SparkleIcon />
                                    <div className="student-competitions-ai-note-copy">
                                        <p className="text-xs font-semibold text-[#30365f]">
                                            Learn smarter with AI
                                        </p>
                                        <p className="mt-0.5 text-xs leading-5 text-[#59618d]">
                                            Get personalised feedback on your
                                            handwritten calculations.
                                        </p>
                                    </div>
                                </aside>
                            </div>

                            <section className="student-selected-competition ui-card-padding self-start rounded-2xl border border-[#e5e8f3] bg-white shadow-[0_10px_35px_rgba(55,63,112,0.07)]">
                                {selectedCompetition ? (
                                    <>
                                        <p className="student-selected-competition-label text-[10px] font-medium text-[#7557e8]">
                                            SELECTED COMPETITION
                                        </p>
                                        <h2 className="student-selected-competition-title ui-section-heading mt-2 text-[#222956]">
                                            {selectedCompetition.name}
                                        </h2>
                                        <p className="student-selected-competition-description ui-subheading mt-1 text-[#59618d]">
                                            Choose a category to begin
                                            practising.
                                        </p>

                                        {selectedCompetition.categories.length >
                                        0 ? (
                                            <div className="student-category-grid mt-3 grid gap-2 min-[560px]:grid-cols-2">
                                                {selectedCompetition.categories.map(
                                                    (category, index) => (
                                                        <article
                                                            className="student-category-card flex min-h-28 flex-col items-start rounded-xl border border-[#e5e8f3] bg-white p-4 shadow-[0_8px_24px_rgba(55,63,112,0.05)]"
                                                            key={category.id}
                                                        >
                                                            <span
                                                                className={`student-category-icon flex h-8 min-w-8 items-center justify-center rounded-lg px-1 text-sm font-semibold ${
                                                                    categoryIconStyles[
                                                                        index %
                                                                            categoryIconStyles.length
                                                                    ]
                                                                }`}
                                                            >
                                                                {getCategoryIcon(
                                                                    category.name,
                                                                )}
                                                            </span>
                                                            <h3 className="student-category-name mt-1.5 text-sm font-semibold text-[#222956]">
                                                                {category.name}
                                                            </h3>
                                                            <p className="student-category-question-count mt-1 text-xs text-[#59618d]">
                                                                Practice
                                                                questions
                                                            </p>
                                                            <Link
                                                                className="student-category-practice-link ui-button mt-auto flex h-10 w-full items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#6255df] to-[#9053e8] px-4 text-white shadow-lg shadow-indigo-500/20 transition hover:-translate-y-0.5"
                                                                href={practice.url(
                                                                    {
                                                                        query: {
                                                                            competition_id:
                                                                                selectedCompetition.id,
                                                                            category_id:
                                                                                category.id,
                                                                        },
                                                                    },
                                                                )}
                                                            >
                                                                Start Practice
                                                                <span aria-hidden="true">
                                                                    →
                                                                </span>
                                                            </Link>
                                                        </article>
                                                    ),
                                                )}
                                            </div>
                                        ) : (
                                            <p className="student-category-empty-state mt-4 rounded-xl bg-[#f7f6fc] px-4 py-5 text-sm leading-6 text-[#7780a2]">
                                                No published questions are
                                                available for this competition
                                                yet.
                                            </p>
                                        )}
                                    </>
                                ) : (
                                    <div className="student-selected-competition-empty flex min-h-40 items-center justify-center text-center">
                                        <p className="max-w-sm text-sm leading-6 text-[#7780a2]">
                                            Active competitions will appear here
                                            when they are available.
                                        </p>
                                    </div>
                                )}
                            </section>
                        </div>
                    </div>
                </main>
                <Footer />
            </div>
        </>
    );
}
