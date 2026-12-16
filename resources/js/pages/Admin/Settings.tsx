import { Head, router, useHttp } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

import { store as loadAiProviderModels } from '@/actions/App/Http/Controllers/AiProviderModelsController';
import { update as updateAiSettings } from '@/routes/admin/settings';
import AdminSidebar from './AdminSidebar';

type AiModel = {
    id: string;
    name: string;
    is_free: boolean | null;
    pricing_label: string | null;
};

type AiProvider = {
    name: string;
    key_url: string;
};

type LoadModelsPayload = {
    provider: string;
    api_key: string;
};

type LoadModelsResponse = {
    models: AiModel[];
};

type SettingsPageProps = {
    aiProviders: Record<string, AiProvider>;
    currentProvider: string | null;
    currentModel: string | null;
    hasApiKey: boolean;
};

function getModelLoadError(
    responseData: string | Record<string, unknown>,
): string {
    let response: unknown = responseData;

    if (typeof responseData === 'string') {
        try {
            response = JSON.parse(responseData);
        } catch {
            return 'Could not load models. Please check the API key and try again.';
        }
    }

    if (
        typeof response === 'object' &&
        response !== null &&
        'message' in response &&
        typeof response.message === 'string'
    ) {
        return response.message;
    }

    return 'Could not load models. Please check the API key and try again.';
}

export default function Settings({
    aiProviders,
    currentProvider,
    currentModel,
    hasApiKey: initialHasApiKey,
}: SettingsPageProps) {
    const firstProvider = Object.keys(aiProviders)[0] ?? '';
    const initialProvider =
        currentProvider && aiProviders[currentProvider]
            ? currentProvider
            : firstProvider;
    const initialModel = currentModel ?? '';
    const [provider, setProvider] = useState(initialProvider);
    const [model, setModel] = useState(initialModel);
    const [models, setModels] = useState<AiModel[]>([]);
    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [modelLoadError, setModelLoadError] = useState('');
    const [apiKey, setApiKey] = useState('');
    const [hasApiKey, setHasApiKey] = useState(initialHasApiKey);
    const [savedProvider, setSavedProvider] = useState(initialProvider);
    const [processing, setProcessing] = useState(false);
    const [saved, setSaved] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const selectedProvider = aiProviders[provider];
    const hasApiKeyForProvider = hasApiKey && provider === savedProvider;
    const canSaveWithoutLoadingModels =
        hasApiKeyForProvider && model === initialModel;
    const {
        setData: setModelRequestData,
        post: postLoadModels,
        processing: loadingModels,
    } = useHttp<LoadModelsPayload, LoadModelsResponse>({
        provider: '',
        api_key: '',
    });

    const handleProviderChange = (nextProvider: string) => {
        setProvider(nextProvider);
        setModel('');
        setModels([]);
        setModelsLoaded(false);
        setModelLoadError('');
        setApiKey('');
        setSaved(false);
        setErrors({});
    };

    const handleLoadModels = async () => {
        const previouslySelectedModel = model;

        setModelRequestData({
            provider,
            api_key: apiKey,
        });
        setModels([]);
        setModel('');
        setModelsLoaded(false);
        setModelLoadError('');
        setSaved(false);
        setErrors({});

        try {
            await postLoadModels(loadAiProviderModels.url(), {
                onSuccess: (response) => {
                    setModels(response.models);
                    setModelsLoaded(true);
                    setModel(
                        response.models.some(
                            (availableModel) =>
                                availableModel.id === previouslySelectedModel,
                        )
                            ? previouslySelectedModel
                            : (response.models[0]?.id ?? ''),
                    );
                },
                onHttpException: (response) => {
                    setModelLoadError(getModelLoadError(response.data));

                    return true;
                },
                onNetworkError: () => {
                    setModelLoadError(
                        'Could not connect to the provider. Check your connection and try again.',
                    );

                    return true;
                },
                onError: (requestErrors) => {
                    const error =
                        requestErrors.provider ?? requestErrors.api_key;

                    setModelLoadError(
                        typeof error === 'string'
                            ? error
                            : 'Please check the provider and API key.',
                    );
                },
            });
        } catch {
            setModelLoadError(
                (currentError) =>
                    currentError ||
                    'Could not load models. Please check the API key and try again.',
            );
        }
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setProcessing(true);
        setSaved(false);
        setErrors({});

        router.put(
            updateAiSettings.url(),
            {
                provider,
                model,
                api_key: apiKey,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setHasApiKey(true);
                    setSavedProvider(provider);
                    setApiKey('');
                    setSaved(true);
                },
                onError: setErrors,
                onFinish: () => setProcessing(false),
            },
        );
    };

    return (
        <main className="ai-settings-page relative flex min-h-screen bg-[#f5f7ff] text-[#242a50]">
            <Head title="AI Settings" />
            <div className="ai-settings-layout flex min-h-screen w-full flex-col lg:flex-row">
                <AdminSidebar activePage="settings" />

                <div className="ai-settings-content min-w-0 flex-1 px-5 py-8 sm:px-8">
                    <div className="ai-settings-container mx-auto max-w-5xl">
                        <header className="ai-settings-header mb-8">
                            <h1 className="ai-settings-title ui-heading text-[#1d2452]">
                                AI Settings
                            </h1>
                            <p className="ai-settings-description ui-subheading mt-1 text-[#7780a2]">
                                Choose an AI provider and configure its API
                                credentials and model.
                            </p>
                        </header>

                        <section className="ai-settings-card rounded-2xl border border-[#e5e8f3] bg-white p-5 shadow-[0_10px_35px_rgba(55,63,112,0.07)] sm:p-8">
                            <form
                                className="ai-settings-form flex flex-col gap-6"
                                onSubmit={handleSubmit}
                            >
                                <div className="ai-settings-field ai-provider-field flex flex-col gap-2">
                                    <label
                                        className="text-sm font-semibold text-[#30365f]"
                                        htmlFor="ai-provider"
                                    >
                                        AI Provider
                                    </label>
                                    <select
                                        className="h-12 w-full rounded-xl border border-[#dce0ef] bg-white px-4 text-sm text-[#30365f] outline-none focus:border-[#7557e8] focus:ring-4 focus:ring-[#7557e8]/10"
                                        id="ai-provider"
                                        disabled={loadingModels}
                                        onChange={(event) =>
                                            handleProviderChange(
                                                event.target.value,
                                            )
                                        }
                                        value={provider}
                                    >
                                        {Object.entries(aiProviders).map(
                                            ([providerId, providerOption]) => (
                                                <option
                                                    key={providerId}
                                                    value={providerId}
                                                >
                                                    {providerOption.name}
                                                </option>
                                            ),
                                        )}
                                    </select>
                                    {errors.provider && (
                                        <p
                                            className="text-sm text-[#dc4c64]"
                                            role="alert"
                                        >
                                            {errors.provider}
                                        </p>
                                    )}
                                </div>

                                {selectedProvider && (
                                    <div className="ai-provider-key-link rounded-xl bg-[#f5f3ff] p-4">
                                        <p className="text-sm text-[#59618d]">
                                            Create an API key for{' '}
                                            <span className="font-semibold text-[#30365f]">
                                                {selectedProvider.name}
                                            </span>
                                            .
                                        </p>
                                        <a
                                            className="mt-2 inline-flex text-sm font-semibold text-[#7557e8] underline underline-offset-4 hover:text-[#5940c7]"
                                            href={selectedProvider.key_url}
                                            rel="noopener noreferrer"
                                            target="_blank"
                                        >
                                            Open {selectedProvider.name} API key
                                            settings
                                        </a>
                                    </div>
                                )}

                                <div className="ai-settings-field ai-api-key-field flex flex-col gap-2">
                                    <label
                                        className="text-sm font-semibold text-[#30365f]"
                                        htmlFor="ai-api-key"
                                    >
                                        API Key
                                    </label>
                                    <input
                                        autoComplete="new-password"
                                        className="h-12 w-full rounded-xl border border-[#dce0ef] px-4 text-sm text-[#30365f] outline-none placeholder:text-[#9aa1b9] focus:border-[#7557e8] focus:ring-4 focus:ring-[#7557e8]/10"
                                        id="ai-api-key"
                                        disabled={loadingModels}
                                        onChange={(event) => {
                                            setApiKey(event.target.value);
                                            setModels([]);
                                            setModel('');
                                            setModelsLoaded(false);
                                            setModelLoadError('');
                                            setSaved(false);
                                        }}
                                        placeholder={
                                            hasApiKeyForProvider
                                                ? 'Leave blank to keep the saved key'
                                                : 'Paste your API key'
                                        }
                                        required={!hasApiKeyForProvider}
                                        type="password"
                                        value={apiKey}
                                    />
                                    <p className="text-xs leading-5 text-[#7780a2]">
                                        {hasApiKeyForProvider
                                            ? 'A key is saved. Enter a new key only if you want to replace it.'
                                            : 'Your key is encrypted before it is stored and is never shown again.'}
                                    </p>
                                    {errors.api_key && (
                                        <p
                                            className="text-sm text-[#dc4c64]"
                                            role="alert"
                                        >
                                            {errors.api_key}
                                        </p>
                                    )}
                                    {hasApiKeyForProvider && (
                                        <p className="ai-api-key-status text-sm font-medium text-[#168a55]">
                                            API key configured
                                        </p>
                                    )}
                                </div>

                                <div className="ai-settings-field ai-model-field flex flex-col gap-2">
                                    <label
                                        className="text-sm font-semibold text-[#30365f]"
                                        htmlFor="ai-model"
                                    >
                                        Available Model
                                    </label>
                                    <select
                                        className="h-12 w-full rounded-xl border border-[#dce0ef] bg-white px-4 text-sm text-[#30365f] outline-none focus:border-[#7557e8] focus:ring-4 focus:ring-[#7557e8]/10 disabled:cursor-not-allowed disabled:bg-[#f5f6fa]"
                                        disabled={
                                            !modelsLoaded || models.length === 0
                                        }
                                        id="ai-model"
                                        onChange={(event) => {
                                            setModel(event.target.value);
                                            setSaved(false);
                                        }}
                                        value={model}
                                    >
                                        {!modelsLoaded && model && (
                                            <option value={model}>
                                                {model} (saved; load to verify)
                                            </option>
                                        )}
                                        {modelsLoaded &&
                                            models.length === 0 && (
                                                <option value="">
                                                    No image-capable models
                                                    found
                                                </option>
                                            )}
                                        {models.map((availableModel) => (
                                            <option
                                                key={availableModel.id}
                                                value={availableModel.id}
                                            >
                                                {availableModel.name}
                                                {availableModel.pricing_label
                                                    ? ` — ${availableModel.pricing_label}`
                                                    : ''}
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        className="ai-model-load-button h-11 w-full rounded-xl border border-[#7557e8] px-4 text-sm font-semibold text-[#7557e8] hover:bg-[#f3f1ff] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                        disabled={
                                            loadingModels ||
                                            !provider ||
                                            (!apiKey.trim() &&
                                                !hasApiKeyForProvider)
                                        }
                                        onClick={() => void handleLoadModels()}
                                        type="button"
                                    >
                                        {loadingModels
                                            ? 'Loading Models...'
                                            : 'Load Available Models'}
                                    </button>
                                    <p className="ai-model-pricing-note text-xs leading-5 text-[#7780a2]">
                                        Only image-capable models are shown.
                                        Free status and prices appear when the
                                        provider supplies them; otherwise,
                                        pricing depends on your provider plan.
                                    </p>
                                    {modelLoadError && (
                                        <p
                                            className="ai-model-load-error text-sm text-[#dc4c64]"
                                            role="alert"
                                        >
                                            {modelLoadError}
                                        </p>
                                    )}
                                    {errors.model && (
                                        <p
                                            className="text-sm text-[#dc4c64]"
                                            role="alert"
                                        >
                                            {errors.model}
                                        </p>
                                    )}
                                </div>

                                {saved && (
                                    <p
                                        aria-live="polite"
                                        className="ai-settings-success rounded-xl bg-[#eefbf5] px-4 py-3 text-sm font-medium text-[#168a55]"
                                    >
                                        AI settings saved successfully.
                                    </p>
                                )}

                                <div className="ai-settings-actions border-t border-[#edf0f7] pt-5">
                                    <button
                                        className="ai-settings-save-button flex h-12 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#6255df] to-[#9053e8] px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                                        disabled={
                                            processing ||
                                            loadingModels ||
                                            !provider ||
                                            !model ||
                                            (!modelsLoaded &&
                                                !canSaveWithoutLoadingModels)
                                        }
                                        type="submit"
                                    >
                                        {processing
                                            ? 'Saving...'
                                            : 'Save AI Settings'}
                                    </button>
                                </div>
                            </form>
                        </section>
                    </div>
                </div>
            </div>
        </main>
    );
}
