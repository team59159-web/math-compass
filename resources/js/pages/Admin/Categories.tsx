import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { useState, type FormEvent } from 'react';

import { dashboard } from '@/routes/admin';
import {
    destroy as destroyCategory,
    store as storeCategory,
    update as updateCategory,
} from '@/routes/admin/categories';
import AdminSidebar from './AdminSidebar';
import AdminTopbar from './AdminTopbar';

type Category = {
    id: number;
    name: string;
};

export default function Categories({ categories }: { categories: Category[] }) {
    const [name, setName] = useState('');
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState('');
    const [editingCategory, setEditingCategory] = useState<Category | null>(
        null,
    );
    const [editName, setEditName] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const normalizedSearch = searchQuery.trim().toLowerCase();
    const visibleCategories = normalizedSearch
        ? categories.filter((category) =>
              category.name.toLowerCase().includes(normalizedSearch),
          )
        : categories;

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setProcessing(true);
        setError('');

        try {
            await axios.post(storeCategory.url(), { name });
            router.reload({ only: ['categories'] });
            setName('');
        } catch (submitError) {
            if (
                axios.isAxiosError(submitError) &&
                submitError.response?.status === 422
            ) {
                setError('Category already exists or the name is invalid.');
            } else {
                setError('Unable to save category. Please try again.');
            }
        } finally {
            setProcessing(false);
        }
    };

    const handleDelete = (category: Category) => {
        if (!window.confirm(`Delete category "${category.name}"?`)) {
            return;
        }

        router.delete(destroyCategory.url(category.id), {
            preserveScroll: true,
        });
    };

    const openEditForm = (category: Category) => {
        setEditingCategory(category);
        setEditName(category.name);
        setError('');
    };

    const closeEditForm = () => {
        setEditingCategory(null);
        setEditName('');
        setError('');
    };

    const handleUpdate = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!editingCategory) {
            return;
        }

        setProcessing(true);
        setError('');

        try {
            router.put(
                updateCategory.url(editingCategory.id),
                { name: editName },
                {
                    onSuccess: closeEditForm,
                    onError: () =>
                        setError(
                            'Category already exists or the name is invalid.',
                        ),
                    onFinish: () => setProcessing(false),
                },
            );
        } catch (submitError) {
            if (
                axios.isAxiosError(submitError) &&
                submitError.response?.status === 422
            ) {
                setError('Category already exists or the name is invalid.');
            } else {
                setError('Unable to update category. Please try again.');
            }
        }
    };

    return (
        <main className="category-page relative flex min-h-screen flex-col bg-[#f5f7ff] text-[#242a50] lg:flex-row">
            <Head title="Categories" />
            <AdminSidebar activePage="categories" />
            <div className="category-page-content min-w-0 flex-1">
                <AdminTopbar
                    onSearchChange={(event) =>
                        setSearchQuery(event.target.value)
                    }
                    placeholder="Search categories..."
                    searchQuery={searchQuery}
                />
                <div className="category-page-container px-5 py-8 sm:px-8">
                    <header className="category-page-header mx-auto mb-8 flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <button
                                className="category-back-button mb-3 text-sm font-medium text-[#7557e8] hover:text-[#5940c7]"
                                onClick={() => router.visit(dashboard.url())}
                                type="button"
                            >
                                ← Back to Dashboard
                            </button>
                            <h1 className="category-page-title ui-heading text-[#1d2452]">
                                Categories Management
                            </h1>
                            <p className="category-page-subtitle ui-subheading mt-1 text-[#7780a2]">
                                Add and remove categories for questions
                            </p>
                        </div>
                    </header>

                    <section className="category-add-card relative mx-auto max-w-5xl rounded-2xl border border-[#e5e8f3] bg-white p-6 shadow-[0_10px_35px_rgba(55,63,112,0.07)]">
                        <h2 className="category-add-title ui-section-heading text-[#222956]">
                            Add Category
                        </h2>
                        <form
                            className="category-add-form mt-5 flex flex-col gap-3 sm:flex-row"
                            onSubmit={handleSubmit}
                        >
                            <input
                                className="category-name-input h-11 flex-1 rounded-xl border border-[#dce0ef] px-4 text-sm text-[#2d345e] transition outline-none placeholder:text-[#9aa1b9] focus:border-[#7557e8] focus:ring-4 focus:ring-[#7557e8]/10"
                                onChange={(event) =>
                                    setName(event.target.value)
                                }
                                placeholder="Enter category name"
                                required
                                value={name}
                            />
                            <button
                                className="category-save-button ui-button h-11 rounded-xl bg-gradient-to-r from-[#6255df] to-[#9053e8] px-6 text-white shadow-lg shadow-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                                disabled={processing}
                                type="submit"
                            >
                                {processing ? 'Saving...' : 'Add Category'}
                            </button>
                        </form>
                        {error && (
                            <p
                                aria-live="polite"
                                className="category-error mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
                            >
                                {error}
                            </p>
                        )}
                    </section>

                    <section className="category-list-card relative mx-auto mt-6 max-w-5xl overflow-hidden rounded-2xl border border-[#e5e8f3] bg-white shadow-[0_10px_35px_rgba(55,63,112,0.07)]">
                        <div className="category-list-header border-b border-[#edf0f7] px-6 py-4">
                            <h2 className="category-list-title ui-section-heading text-[#222956]">
                                Categories
                            </h2>
                        </div>
                        {visibleCategories.length === 0 ? (
                            <p className="category-empty-state px-6 py-10 text-center text-sm text-[#7780a2]">
                                {normalizedSearch
                                    ? 'No categories match your search.'
                                    : 'No categories added yet.'}
                            </p>
                        ) : (
                            <div className="category-list-scroll overflow-x-auto">
                                <table className="category-table w-full">
                                    <thead className="category-table-head bg-[#f7f8fc] text-left text-xs font-semibold text-[#56618a]">
                                        <tr>
                                            <th className="category-name-header px-6 py-4">
                                                Name
                                            </th>
                                            <th className="category-action-header px-6 py-4 text-right">
                                                Action
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="category-table-body divide-y divide-[#edf0f7]">
                                        {visibleCategories.map((category) => (
                                            <tr
                                                className="category-row text-sm hover:bg-[#fafaff]"
                                                key={category.id}
                                            >
                                                <td className="category-name px-6 py-4 font-medium text-[#30365f]">
                                                    {category.name}
                                                </td>
                                                <td className="category-action px-6 py-4 text-right">
                                                    <div className="category-actions flex justify-end gap-2">
                                                        <button
                                                            className="category-edit-button rounded-lg border border-[#dce0ef] px-4 py-2 text-sm font-medium text-[#59618d] hover:border-[#7557e8] hover:text-[#7557e8]"
                                                            onClick={() =>
                                                                openEditForm(
                                                                    category,
                                                                )
                                                            }
                                                            type="button"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            className="category-delete-button rounded-lg border border-[#f2dfe5] px-4 py-2 text-sm font-medium text-[#dc4c64] hover:bg-red-50"
                                                            onClick={() =>
                                                                handleDelete(
                                                                    category,
                                                                )
                                                            }
                                                            type="button"
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </div>
            </div>

            {editingCategory && (
                <div
                    aria-modal="true"
                    className="category-edit-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-[#151b40]/55 p-4 backdrop-blur-sm"
                    role="dialog"
                >
                    <div className="category-edit-modal relative w-full max-w-md rounded-3xl bg-white shadow-2xl">
                        <div className="category-edit-modal-header border-b border-[#edf0f7] px-6 py-5">
                            <h2 className="category-edit-modal-title ui-heading text-[#1d2452]">
                                Edit Category
                            </h2>
                            <p className="category-edit-modal-subtitle ui-subheading mt-1 text-[#7780a2]">
                                Update category name
                            </p>
                        </div>
                        <form
                            className="category-edit-form ui-card-padding ui-section-stack"
                            onSubmit={handleUpdate}
                        >
                            <input
                                className="category-edit-input h-11 w-full rounded-xl border border-[#dce0ef] px-4 text-sm text-[#2d345e] transition outline-none placeholder:text-[#9aa1b9] focus:border-[#7557e8] focus:ring-4 focus:ring-[#7557e8]/10"
                                onChange={(event) =>
                                    setEditName(event.target.value)
                                }
                                required
                                value={editName}
                            />
                            {error && (
                                <p
                                    aria-live="polite"
                                    className="category-edit-error rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
                                >
                                    {error}
                                </p>
                            )}
                            <div className="category-edit-actions flex gap-3 border-t border-[#edf0f7] pt-6">
                                <button
                                    className="category-edit-cancel ui-button h-11 flex-1 rounded-xl border border-[#dce0ef] px-6 text-[#59618d] hover:bg-[#f7f8fc]"
                                    onClick={closeEditForm}
                                    type="button"
                                >
                                    Cancel
                                </button>
                                <button
                                    className="category-edit-save ui-button h-11 flex-1 rounded-xl bg-gradient-to-r from-[#6255df] to-[#9053e8] px-6 text-white shadow-lg shadow-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60"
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
