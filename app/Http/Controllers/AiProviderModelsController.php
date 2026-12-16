<?php

namespace App\Http\Controllers;

use App\Exceptions\AiModelCatalogException;
use App\Http\Requests\LoadAiProviderModelsRequest;
use App\Models\AiSetting;
use App\Services\AiProviderModelsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class AiProviderModelsController extends Controller
{
    public function store(
        LoadAiProviderModelsRequest $request,
        AiProviderModelsService $modelsService,
    ): JsonResponse {
        $provider = $request->validated('provider');
        $setting = AiSetting::query()->first();
        $providedApiKey = $request->validated('api_key');
        $apiKey = filled($providedApiKey)
            ? $providedApiKey
            : ($setting?->provider === $provider ? $setting->api_key : null);

        if (blank($apiKey)) {
            return response()->json([
                'message' => 'Enter an API key before loading models.',
            ], 422);
        }

        try {
            $models = $modelsService->listImageModels($provider, $apiKey);
        } catch (AiModelCatalogException $exception) {
            Log::warning('Could not load models for an AI provider.', [
                'provider' => $provider,
                'reason' => $exception->getMessage(),
            ]);

            return response()->json([
                'message' => $exception->getMessage(),
            ], 502);
        }

        Cache::put(
            $modelsService->cacheKey(
                (string) $request->user('admin')->getAuthIdentifier(),
                $provider,
                $apiKey,
            ),
            array_column($models, 'id'),
            now()->addMinutes(30),
        );

        return response()->json(['models' => $models]);
    }
}
