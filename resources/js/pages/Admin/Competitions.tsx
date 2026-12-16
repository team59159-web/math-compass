import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { useState, type FormEvent } from 'react';

import { dashboard } from '@/routes/admin';
import {
    destroy as destroyCompetition,
    store as storeCompetition,
    update as updateCompetition,
} from '@/routes/admin/competitions';
import AdminSidebar from './AdminSidebar';
import AdminTopbar from './AdminTopbar';

type Competition = {
    id: number;
    name: string;
};

export default function Competitions({
    competitions,
}: {
    competitions: Competition[];
}) {
    const [name, setName] = useState('');
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState('');
    const [editingCompetition, setEditingCompetition] =
        useState<Competition | null>(null);
    const [editName, setEditName] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const normalizedSearch = searchQuery.trim().toLowerCase();
    const visibleCompetitions = normalizedSearch
        ? competitions.filter((competition) =>
              competition.name.toLowerCase().includes(normalizedSearch),
          )
        : competitions;

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setProcessing(true);
        setError('');

        try {
            await axios.post(storeCompetition.url(), { name });
            router.reload({ only: ['competitions'] });
            setName('');
        } catch (submitError) {
            if (
                axios.isAxiosError(submitError) &&
                submitError.response?.status === 422
            ) {
                setError('Competition already exists or the name is invalid.');
            } else {
                setError('Unable to save competition. Please try again.');
            }
        } finally {
            setProcessing(false);
        }
    };

    const handleDelete = (competition: Competition) => {
        if (!window.confirm(`Delete competition "${competition.name}"?`)) {
            return;
        }

        router.delete(destroyCompetition.url(competition.id), {
            preserveScroll: true,
        });
    };

    const openEditForm = (competition: Competition) => {
        setEditingCompetition(competition);
        setEditName(competition.name);
        setError('');
    };

    const closeEditForm = () => {
        setEditingCompetition(null);
        setEditName('');
        setError('');
    };

    const handleUpdate = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!editingCompetition) {
            return;
        }

        setProcessing(true);
        setError('');

        try {
            router.put(
                updateCompetition.url(editingCompetition.id),
                { name: editName },
                {
                    onSuccess: closeEditForm,
                    onError: () =>
                        setError(
                            'Competition already exists or the name is invalid.',
                        ),
                    onFinish: () => setProcessing(false),
                },
            );
        } catch (submitError) {
            if (
                axios.isAxiosError(submitError) &&
                submitError.response?.status === 422
            ) {
                setError('Competition already exists or the name is invalid.');
            } else {
                setError('Unable to update competition. Please try again.');
            }
        }
    };

    return (
        <main className="competition-page relative flex min-h-screen flex-col bg-[#f5f7ff] text-[#242a50] lg:flex-row">
            <Head title="Competitions" />
            <AdminSidebar activePage="competitions" />
            <div className="competition-page-content min-w-0 flex-1">
                <AdminTopbar
                    onSearchChange={(event) =>
                        setSearchQuery(event.target.value)
                    }
                    placeholder="Search competitions..."
                    searchQuery={searchQuery}
                />
                <div className="competition-page-container px-5 py-8 sm:px-8">
                    <header className="competition-page-header mx-auto mb-8 flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <button
                                className="competition-back-button mb-3 text-sm font-medium text-[#7557e8] hover:text-[#5940c7]"
                                onClick={() => router.visit(dashboard.url())}
                                type="button"
                            >
                                ← Back to Dashboard
                            </button>
                            <h1 className="competition-page-title ui-heading text-[#1d2452]">
                                Competitions Management
                            </h1>
                            <p className="competition-page-subtitle ui-subheading mt-1 text-[#7780a2]">
                                Add and remove competitions for questions
                            </p>
                        </div>
                    </header>

                    <section className="competition-add-card relative mx-auto max-w-5xl rounded-2xl border border-[#e5e8f3] bg-white p-6 shadow-[0_10px_35px_rgba(55,63,112,0.07)]">
                        <h2 className="competition-add-title ui-section-heading text-[#222956]">
                            Add Competition
                        </h2>
                        <form
                            className="competition-add-form mt-5 flex flex-col gap-3 sm:flex-row"
                            onSubmit={handleSubmit}
                        >
                            <input
                                className="competition-name-input h-11 flex-1 rounded-xl border border-[#dce0ef] px-4 text-sm text-[#2d345e] transition outline-none placeholder:text-[#9aa1b9] focus:border-[#7557e8] focus:ring-4 focus:ring-[#7557e8]/10"
                                onChange={(event) =>
                                    setName(event.target.value)
                                }
                                placeholder="Enter competition name"
                                required
                                value={name}
                            />
                            <button
                                className="competition-save-button ui-button h-11 rounded-xl bg-gradient-to-r from-[#6255df] to-[#9053e8] px-6 text-white shadow-lg shadow-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                                disabled={processing}
                                type="submit"
                            >
                                {processing ? 'Saving...' : 'Add Competition'}
                            </button>
                        </form>
                        {error && (
                            <p
                                aria-live="polite"
                                className="competition-error mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
                            >
                                {error}
                            </p>
                        )}
                    </section>

                    <section className="competition-list-card relative mx-auto mt-6 max-w-5xl overflow-hidden rounded-2xl border border-[#e5e8f3] bg-white shadow-[0_10px_35px_rgba(55,63,112,0.07)]">
                        <div className="competition-list-header border-b border-[#edf0f7] px-6 py-4">
                            <h2 className="competition-list-title ui-section-heading text-[#222956]">
                                Competitions
                            </h2>
                        </div>
                        {visibleCompetitions.length === 0 ? (
                            <p className="competition-empty-state px-6 py-10 text-center text-sm text-[#7780a2]">
                                {normalizedSearch
                                    ? 'No competitions match your search.'
                                    : 'No competitions added yet.'}
                            </p>
                        ) : (
                            <div className="competition-list-scroll overflow-x-auto">
                                <table className="competition-table w-full">
                                    <thead className="competition-table-head bg-[#f7f8fc] text-left text-xs font-semibold text-[#56618a]">
                                        <tr>
                                            <th className="competition-name-header px-6 py-4">
                                                Name
                                            </th>
                                            <th className="competition-action-header px-6 py-4 text-right">
                                                Action
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="competition-table-body divide-y divide-[#edf0f7]">
                                        {visibleCompetitions.map(
                                            (competition) => (
                                                <tr
                                                    className="competition-row text-sm hover:bg-[#fafaff]"
                                                    key={competition.id}
                                                >
                                                    <td className="competition-name px-6 py-4 font-medium text-[#30365f]">
                                                        {competition.name}
                                                    </td>
                                                    <td className="competition-action px-6 py-4 text-right">
                                                        <div className="competition-actions flex justify-end gap-2">
                                                            <button
                                                                className="competition-edit-button rounded-lg border border-[#dce0ef] px-4 py-2 text-sm font-medium text-[#59618d] hover:border-[#7557e8] hover:text-[#7557e8]"
                                                                onClick={() =>
                                                                    openEditForm(
                                                                        competition,
                                                                    )
                                                                }
                                                                type="button"
                                                            >
                                                                Edit
                                                            </button>
                                                            <button
                                                                className="competition-delete-button rounded-lg border border-[#f2dfe5] px-4 py-2 text-sm font-medium text-[#dc4c64] hover:bg-red-50"
                                                                onClick={() =>
                                                                    handleDelete(
                                                                        competition,
                                                                    )
                                                                }
                                                                type="button"
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ),
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </div>
            </div>

            {editingCompetition && (
                <div
                    aria-modal="true"
                    className="competition-edit-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-[#151b40]/55 p-4 backdrop-blur-sm"
                    role="dialog"
                >
                    <div className="competition-edit-modal relative w-full max-w-md rounded-3xl bg-white shadow-2xl">
                        <div className="competition-edit-modal-header border-b border-[#edf0f7] px-6 py-5">
                            <h2 className="competition-edit-modal-title ui-heading text-[#1d2452]">
                                Edit Competition
                            </h2>
                            <p className="competition-edit-modal-subtitle ui-subheading mt-1 text-[#7780a2]">
                                Update competition name
                            </p>
                        </div>
                        <form
                            className="competition-edit-form ui-card-padding ui-section-stack"
                            onSubmit={handleUpdate}
                        >
                            <input
                                className="competition-edit-input h-11 w-full rounded-xl border border-[#dce0ef] px-4 text-sm text-[#2d345e] transition outline-none placeholder:text-[#9aa1b9] focus:border-[#7557e8] focus:ring-4 focus:ring-[#7557e8]/10"
                                onChange={(event) =>
                                    setEditName(event.target.value)
                                }
                                required
                                value={editName}
                            />
                            {error && (
                                <p
                                    aria-live="polite"
                                    className="competition-edit-error rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
                                >
                                    {error}
                                </p>
                            )}
                            <div className="competition-edit-actions flex gap-3 border-t border-[#edf0f7] pt-6">
                                <button
                                    className="competition-edit-cancel ui-button h-11 flex-1 rounded-xl border border-[#dce0ef] px-6 text-[#59618d] hover:bg-[#f7f8fc]"
                                    onClick={closeEditForm}
                                    type="button"
                                >
                                    Cancel
                                </button>
                                <button
                                    className="competition-edit-save ui-button h-11 flex-1 rounded-xl bg-gradient-to-r from-[#6255df] to-[#9053e8] px-6 text-white shadow-lg shadow-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                                    disabled={processing}
                                    type="submit"
                                >
                                    {processing ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </main>
    );
}
