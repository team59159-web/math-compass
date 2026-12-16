import { Head, router, usePage } from '@inertiajs/react';

import { index as categoriesIndex } from '@/routes/admin/categories';
import { index as competitionsIndex } from '@/routes/admin/competitions';
import { index as questionsIndex } from '@/routes/admin/questions';
import AdminSidebar from './AdminSidebar';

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

function StatCard({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: number;
}) {
    return (
        <article className="stat-card rounded-2xl border border-[#e5e8f3] bg-white p-5 shadow-[0_8px_28px_rgba(55,63,112,0.06)]">
            <div className="stat-card-icon mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#f1efff] text-[#7557e8]">
                {icon}
            </div>
            <p className="stat-card-label text-sm text-[#7780a2]">{label}</p>
            <p className="stat-card-value mt-1 text-2xl font-bold text-[#222956]">
                {value}
            </p>
        </article>
    );
}

function QuickAction({
    icon,
    label,
    onClick,
}: {
    icon: React.ReactNode;
    label: string;
    onClick: () => void;
}) {
    return (
        <button
            className="quick-action-card flex min-h-24 items-center justify-center gap-3 rounded-2xl border border-[#e5e8f3] bg-white px-5 text-sm font-semibold text-[#39416d] shadow-[0_8px_28px_rgba(55,63,112,0.05)] transition hover:-translate-y-0.5 hover:border-[#7557e8] hover:text-[#7557e8]"
            onClick={onClick}
            type="button"
        >
            <span className="quick-action-icon flex h-9 w-9 items-center justify-center rounded-full bg-[#f1efff] text-[#7557e8]">
                {icon}
            </span>
            {label}
        </button>
    );
}

export default function Dashboard() {
    const {
        questionCounts = {
            all: 0,
            published: 0,
            draft: 0,
            unpublished: 0,
        },
        competitionCount = 0,
        categoryCount = 0,
        studentCount = 0,
        categoryCounts = [],
        recentQuestions = [],
    } = usePage().props;
    const publishedPercent =
        questionCounts.all === 0
            ? 0
            : (questionCounts.published / questionCounts.all) * 100;
    const draftPercent =
        questionCounts.all === 0
            ? 0
            : (questionCounts.draft / questionCounts.all) * 100;
    const unpublishedPercent =
        questionCounts.all === 0
            ? 0
            : (questionCounts.unpublished / questionCounts.all) * 100;
    const maxCategoryCount = Math.max(
        ...categoryCounts.map((category) => category.count),
        1,
    );

    return (
        <main className="dashboard-overview-page relative flex min-h-screen flex-col bg-[#f5f7ff] text-[#242a50] lg:flex-row">
            <Head title="Dashboard" />
            <AdminSidebar activePage="dashboard" />

            <div className="dashboard-overview-content min-w-0 flex-1 px-5 py-8 sm:px-8">
                <div className="dashboard-overview-container mx-auto max-w-6xl">
                    <header className="dashboard-overview-header mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="dashboard-overview-title ui-heading text-[#1d2452]">
                                Dashboard Overview
                            </h1>
                            <p className="dashboard-overview-subtitle ui-subheading mt-1 text-[#7780a2]">
                                Welcome back, Admin! Here&apos;s your platform
                                overview.
                            </p>
                        </div>
                        <button
                            className="add-question-overview-button ui-button h-11 rounded-xl bg-gradient-to-r from-[#6255df] to-[#9053e8] px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20"
                            onClick={() => router.visit(questionsIndex.url())}
                            type="button"
                        >
                            + Add Question
                        </button>
                    </header>

                    <section className="stats-grid mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <StatCard
                            icon={
                                <Icon>
                                    <circle cx="12" cy="12" r="9" />
                                    <path d="M9.7 9a2.4 2.4 0 1 1 3.7 2c-1.1.7-1.4 1.2-1.4 2.2M12 17h.01" />
                                </Icon>
                            }
                            label="Total Questions"
                            value={questionCounts.all}
                        />
                        <StatCard
                            icon={
                                <Icon>
                                    <path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4Z" />
                                    <path d="M7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4" />
                                </Icon>
                            }
                            label="Competitions"
                            value={competitionCount}
                        />
                        <StatCard
                            icon={
                                <Icon>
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
                                </Icon>
                            }
                            label="Categories"
                            value={categoryCount}
                        />
                        <StatCard
                            icon={
                                <Icon>
                                    <circle cx="9" cy="8" r="3" />
                                    <path d="M3.5 20a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5.5M17 14a5 5 0 0 1 4 5" />
                                </Icon>
                            }
                            label="Total Students"
                            value={studentCount}
                        />
                    </section>

                    <section className="overview-chart-grid mb-6 grid gap-5 lg:grid-cols-2">
                        <article className="questions-overview-card rounded-2xl border border-[#e5e8f3] bg-white p-6 shadow-[0_8px_28px_rgba(55,63,112,0.06)]">
                            <h2 className="overview-card-title ui-section-heading text-[#222956]">
                                Questions Overview
                            </h2>
                            <div className="questions-overview-content mt-5 flex flex-col items-center gap-6 sm:flex-row">
                                <div
                                    className="question-donut flex h-36 w-36 shrink-0 items-center justify-center rounded-full"
                                    style={{
                                        background: `conic-gradient(#7557e8 0 ${publishedPercent}%, #f59e0b ${publishedPercent}% ${
                                            publishedPercent + draftPercent
                                        }%, #3b82f6 ${
                                            publishedPercent + draftPercent
                                        }% ${
                                            publishedPercent +
                                            draftPercent +
                                            unpublishedPercent
                                        }%)`,
                                    }}
                                >
                                    <div className="question-donut-center flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white">
                                        <span className="text-2xl font-bold text-[#222956]">
                                            {questionCounts.all}
                                        </span>
                                        <span className="text-xs text-[#7780a2]">
                                            Questions
                                        </span>
                                    </div>
                                </div>
                                <div className="question-legend flex w-full flex-col gap-3">
                                    {[
                                        {
                                            label: 'Published',
                                            count: questionCounts.published,
                                            color: 'bg-[#7557e8]',
                                        },
                                        {
                                            label: 'Draft',
                                            count: questionCounts.draft,
                                            color: 'bg-[#f59e0b]',
                                        },
                                        {
                                            label: 'Unpublished',
                                            count: questionCounts.unpublished,
                                            color: 'bg-[#3b82f6]',
                                        },
                                    ].map((item) => (
                                        <div
                                            className="question-legend-row flex items-center justify-between text-sm"
                                            key={item.label}
                                        >
                                            <span className="flex items-center gap-2 text-[#59618d]">
                                                <span
                                                    className={`h-2.5 w-2.5 rounded-full ${item.color}`}
                                                />
                                                {item.label}
                                            </span>
                                            <span className="font-semibold text-[#222956]">
                                                {item.count}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </article>

                        <article className="category-overview-card rounded-2xl border border-[#e5e8f3] bg-white p-6 shadow-[0_8px_28px_rgba(55,63,112,0.06)]">
                            <h2 className="overview-card-title ui-section-heading text-[#222956]">
                                Questions by Category
                            </h2>
                            <div className="category-bars mt-5 flex flex-col gap-4">
                                {categoryCounts.length === 0 ? (
                                    <p className="text-sm text-[#7780a2]">
                                        No category data available.
                                    </p>
                                ) : (
                                    categoryCounts.map((category) => (
                                        <div
                                            className="category-bar-row"
                                            key={category.name}
                                        >
                                            <div className="mb-1.5 flex items-center justify-between text-xs text-[#59618d]">
                                                <span>{category.name}</span>
                                                <span>{category.count}</span>
                                            </div>
                                            <div className="h-2 overflow-hidden rounded-full bg-[#f0f1f8]">
                                                <div
                                                    className="h-full rounded-full bg-gradient-to-r from-[#7557e8] to-[#d557e8]"
                                                    style={{
                                                        width: `${(category.count / maxCategoryCount) * 100}%`,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </article>
                    </section>

                    <section className="recent-questions-card mb-6 overflow-hidden rounded-2xl border border-[#e5e8f3] bg-white shadow-[0_8px_28px_rgba(55,63,112,0.06)]">
                        <div className="recent-questions-header flex items-center justify-between border-b border-[#edf0f7] px-6 py-4">
                            <h2 className="overview-card-title ui-section-heading text-[#222956]">
                                Recently Added Questions
                            </h2>
                            <button
                                className="text-sm font-medium text-[#7557e8]"
                                onClick={() =>
                                    router.visit(questionsIndex.url())
                                }
                                type="button"
                            >
                                View All
                            </button>
                        </div>
                        {recentQuestions.length === 0 ? (
                            <p className="px-6 py-10 text-center text-sm text-[#7780a2]">
                                No questions added yet.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="recent-questions-table w-full text-left text-sm">
                                    <thead className="bg-[#f7f8fc] text-xs text-[#56618a]">
                                        <tr>
                                            <th className="px-6 py-3">
                                                Question
                                            </th>
                                            <th className="px-6 py-3">
                                                Category
                                            </th>
                                            <th className="px-6 py-3">
                                                Status
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#edf0f7]">
                                        {recentQuestions.map((question) => (
                                            <tr
                                                className="text-[#59618d]"
                                                key={question.id}
                                            >
                                                <td className="px-6 py-4 font-medium text-[#30365f]">
                                                    {question.question}
                                                </td>
                                                <td className="px-6 py-4">
                                                    {question.category}
                                                </td>
                                                <td className="px-6 py-4">
                                                    {question.status
                                                        .charAt(0)
                                                        .toUpperCase() +
                                                        question.status.slice(
                                                            1,
                                                        )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    <section className="quick-actions-section">
                        <h2 className="overview-card-title ui-section-heading mb-4 text-[#222956]">
                            Quick Actions
                        </h2>
                        <div className="quick-actions-grid grid gap-4 sm:grid-cols-3">
                            <QuickAction
                                icon={
                                    <Icon>
                                        <circle cx="12" cy="12" r="9" />
                                        <path d="M9.7 9a2.4 2.4 0 1 1 3.7 2c-1.1.7-1.4 1.2-1.4 2.2M12 17h.01" />
                                    </Icon>
                                }
                                label="Add Question"
                                onClick={() =>
                                    router.visit(questionsIndex.url())
                                }
                            />
                            <QuickAction
                                icon={
                                    <Icon>
                                        <path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4Z" />
                                    </Icon>
                                }
                                label="Add Competition"
                                onClick={() =>
                                    router.visit(competitionsIndex.url())
                                }
                            />
                            <QuickAction
                                icon={
                                    <Icon>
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
                                    </Icon>
                                }
                                label="Add Category"
                                onClick={() =>
                                    router.visit(categoriesIndex.url())
                                }
                            />
                        </div>
                    </section>
                </div>
            </div>
        </main>
    );
}
