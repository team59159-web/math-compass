<?php

namespace App\Http\Controllers;

use App\Models\AiSetting;
use App\Services\AiProviderModelsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AdminSettingsController extends Controller
{
    public function index(): Response
    {
        $providers = config('ai.providers');
        $setting = AiSetting::query()->first();

        return Inertia::render('Admin/Settings', [
            'aiProviders' => $providers,
            'currentProvider' => $setting?->provider,
            'currentModel' => $setting?->model,
            'hasApiKey' => filled($setting?->api_key),
        ]);
    }

    public function update(
        Request $request,
        AiProviderModelsService $modelsService,
    ): RedirectResponse {
        $providers = config('ai.providers');
        $setting = AiSetting::query()->first();
        $selectedProvider = $request->input('provider');
        $providedApiKey = $request->input('api_key');
        $apiKey = is_string($providedApiKey) && filled($providedApiKey)
            ? $providedApiKey
            : ($setting?->provider === $selectedProvider
                ? $setting->api_key
                : null);
        $availableModels = is_string($selectedProvider) &&
            isset($providers[$selectedProvider]) &&
            is_string($apiKey)
            ? Cache::get($modelsService->cacheKey(
                (string) $request->user('admin')->getAuthIdentifier(),
                $selectedProvider,
                $apiKey,
            ), [])
            : [];

        if (
            $setting !== null &&
            $setting->provider === $selectedProvider &&
            $apiKey === $setting->api_key &&
            is_string($setting->model)
        ) {
            $availableModels[] = $setting->model;
        }

        $validated = $request->validate([
            'provider' => [
                'required',
                'string',
                Rule::in(array_keys($providers)),
            ],
            'model' => [
                'required',
                'string',
                'max:255',
                Rule::in($availableModels),
            ],
            'api_key' => [
                Rule::requiredIf(
                    $setting === null ||
                        blank($setting->api_key) ||
                        $setting->provider !== $selectedProvider,
                ),
                'nullable',
                'string',
                'max:4096',
            ],
        ]);

        $setting ??= AiSetting::query()->firstOrNew(['id' => 1]);
        $setting->provider = $validated['provider'];
        $setting->model = $validated['model'];
        $setting->include_question = true;

        if (filled($validated['api_key'] ?? null)) {
            $setting->api_key = $validated['api_key'];
        }

        $setting->save();

        return redirect()->route('admin.settings.index');
    }
}
