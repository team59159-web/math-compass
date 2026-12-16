<?php

namespace App\Services;

use App\Exceptions\AiModelCatalogException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AiProviderModelsService
{
    /**
     * @return array<int, array{
     *     id: string,
     *     name: string,
     *     is_free: bool|null,
     *     pricing_label: string|null,
     *     input_price: float|null,
     *     output_price: float|null
     * }>
     */
    public function listImageModels(string $provider, string $apiKey): array
    {
        $models = match ($provider) {
            'gemini' => $this->listGeminiModels($apiKey),
            'anthropic' => $this->listAnthropicModels($apiKey),
            'qwen' => $this->listQwenModels($apiKey),
            'openrouter' => $this->listOpenRouterModels($apiKey),
            'openai' => $this->listOpenAiModels($apiKey),
            default => throw new AiModelCatalogException(
                'This AI provider is not supported.',
            ),
        };

        if ($models === []) {
            throw new AiModelCatalogException(
                'No image-capable models are available for this API key.',
            );
        }

        usort($models, function (array $first, array $second): int {
            if ($first['is_free'] === true && $second['is_free'] !== true) {
                return -1;
            }

            if ($first['is_free'] !== true && $second['is_free'] === true) {
                return 1;
            }

            $firstHasPricing = $first['input_price'] !== null &&
                $first['output_price'] !== null;
            $secondHasPricing = $second['input_price'] !== null &&
                $second['output_price'] !== null;

            if ($firstHasPricing !== $secondHasPricing) {
                return $firstHasPricing ? -1 : 1;
            }

            if ($firstHasPricing && $secondHasPricing) {
                $firstTotal = $first['input_price'] + $first['output_price'];
                $secondTotal = $second['input_price'] + $second['output_price'];

                if ($firstTotal !== $secondTotal) {
                    return $firstTotal <=> $secondTotal;
                }
            }

            return strnatcasecmp($first['name'], $second['name']);
        });

        return $models;
    }

    public function cacheKey(
        string $adminId,
        string $provider,
        string $apiKey,
    ): string {
        return 'ai-provider-models:'.hash(
            'sha256',
            $adminId.'|'.$provider.'|'.$apiKey,
        );
    }

    /**
     * @return array<int, array{
     *     id: string,
     *     name: string,
     *     is_free: bool|null,
     *     pricing_label: string|null,
     *     input_price: float|null,
     *     output_price: float|null
     * }>
     */
    private function listGeminiModels(string $apiKey): array
    {
        $models = [];
        $pageToken = null;

        do {
            $query = ['pageSize' => 1000];

            if ($pageToken !== null) {
                $query['pageToken'] = $pageToken;
            }

            $response = $this->get(
                'gemini',
                'https://generativelanguage.googleapis.com/v1beta/models',
                ['x-goog-api-key' => $apiKey],
                $query,
            );

            foreach ($response['models'] ?? [] as $model) {
                if (! is_array($model)) {
                    continue;
                }

                $id = $model['baseModelId'] ??
                    basename((string) ($model['name'] ?? ''));
                $methods = $model['supportedGenerationMethods'] ?? [];

                if (
                    ! is_string($id) ||
                    ! str_starts_with($id, 'gemini-') ||
                    ! is_array($methods) ||
                    ! in_array('generateContent', $methods, true)
                ) {
                    continue;
                }

                $models[] = $this->model(
                    $id,
                    $this->displayName($model['displayName'] ?? null, $id),
                );
            }

            $nextPageToken = $response['nextPageToken'] ?? null;

            if (
                is_string($nextPageToken) &&
                $nextPageToken !== '' &&
                $nextPageToken !== $pageToken
            ) {
                $pageToken = $nextPageToken;
            } else {
                $pageToken = null;
            }
        } while ($pageToken !== null);

        return $models;
    }

    /**
     * @return array<int, array{
     *     id: string,
     *     name: string,
     *     is_free: bool|null,
     *     pricing_label: string|null,
     *     input_price: float|null,
     *     output_price: float|null
     * }>
     */
    private function listAnthropicModels(string $apiKey): array
    {
        $models = [];
        $afterId = null;

        do {
            $query = ['limit' => 1000];

            if ($afterId !== null) {
                $query['after_id'] = $afterId;
            }

            $response = $this->get(
                'anthropic',
                'https://api.anthropic.com/v1/models',
                [
                    'x-api-key' => $apiKey,
                    'anthropic-version' => '2023-06-01',
                ],
                $query,
            );

            foreach ($response['data'] ?? [] as $model) {
                if (! is_array($model)) {
                    continue;
                }

                $id = $model['id'] ?? null;
                $imageInputSupported =
                    $model['capabilities']['image_input']['supported'] ?? false;

                if (! is_string($id) || $imageInputSupported !== true) {
                    continue;
                }

                $models[] = $this->model(
                    $id,
                    $this->displayName($model['display_name'] ?? null, $id),
                );
            }

            $nextAfterId = $response['last_id'] ?? null;
            $afterId = ($response['has_more'] ?? false) === true &&
                is_string($nextAfterId) &&
                $nextAfterId !== '' &&
                $nextAfterId !== $afterId
                ? $nextAfterId
                : null;
        } while ($afterId !== null);

        return $models;
    }

    /**
     * @return array<int, array{
     *     id: string,
     *     name: string,
     *     is_free: bool|null,
     *     pricing_label: string|null,
     *     input_price: float|null,
     *     output_price: float|null
     * }>
     */
    private function listQwenModels(string $apiKey): array
    {
        $response = $this->get(
            'qwen',
            'https://dashscope.aliyuncs.com/compatible-mode/v1/models',
            ['Authorization' => 'Bearer '.$apiKey],
        );
        $models = [];

        foreach ($response['data'] ?? [] as $model) {
            if (! is_array($model)) {
                continue;
            }

            $id = $model['id'] ?? null;

            if (! is_string($id) || ! $this->isQwenImageModel($id)) {
                continue;
            }

            $models[] = $this->model($id, $id);
        }

        return $models;
    }

    /**
     * @return array<int, array{
     *     id: string,
     *     name: string,
     *     is_free: bool|null,
     *     pricing_label: string|null,
     *     input_price: float|null,
     *     output_price: float|null
     * }>
     */
    private function listOpenRouterModels(string $apiKey): array
    {
        $response = $this->get(
            'openrouter',
            'https://openrouter.ai/api/v1/models/user',
            ['Authorization' => 'Bearer '.$apiKey],
        );
        $models = [];

        foreach ($response['data'] ?? [] as $model) {
            if (! is_array($model)) {
                continue;
            }

            $id = $model['id'] ?? null;
            $inputModalities = $model['architecture']['input_modalities'] ?? [];
            $outputModalities = $model['architecture']['output_modalities'] ?? [];

            if (
                ! is_string($id) ||
                ! is_array($inputModalities) ||
                ! in_array('image', $inputModalities, true) ||
                ! is_array($outputModalities) ||
                ! in_array('text', $outputModalities, true)
            ) {
                continue;
            }

            $pricing = $model['pricing'] ?? [];
            $inputPrice = $this->pricePerMillionTokens(
                $pricing['prompt'] ?? null,
            );
            $outputPrice = $this->pricePerMillionTokens(
                $pricing['completion'] ?? null,
            );
            $isFree = $inputPrice === null || $outputPrice === null
                ? null
                : $inputPrice === 0.0 && $outputPrice === 0.0;
            $pricingLabel = $isFree === true
                ? 'Free'
                : $this->openRouterPricingLabel($inputPrice, $outputPrice);

            $models[] = $this->model(
                $id,
                $this->displayName($model['name'] ?? null, $id),
                $isFree,
                $pricingLabel,
                $inputPrice,
                $outputPrice,
            );
        }

        return $models;
    }

    /**
     * @return array<int, array{
     *     id: string,
     *     name: string,
     *     is_free: bool|null,
     *     pricing_label: string|null,
     *     input_price: float|null,
     *     output_price: float|null
     * }>
     */
    private function listOpenAiModels(string $apiKey): array
    {
        $response = $this->get(
            'openai',
            'https://api.openai.com/v1/models',
            ['Authorization' => 'Bearer '.$apiKey],
        );
        $models = [];

        foreach ($response['data'] ?? [] as $model) {
            if (! is_array($model)) {
                continue;
            }

            $id = $model['id'] ?? null;

            if (! is_string($id) || ! $this->isOpenAiImageModel($id)) {
                continue;
            }

            $models[] = $this->model($id, $id);
        }

        return $models;
    }

    /**
     * @param  array<string, string>  $headers
     * @param  array<string, scalar>  $query
     * @return array<string, mixed>
     */
    private function get(
        string $provider,
        string $url,
        array $headers,
        array $query = [],
    ): array {
        try {
            $response = Http::acceptJson()
                ->connectTimeout(5)
                ->timeout(20)
                ->withHeaders($headers)
                ->get($url, $query);
        } catch (ConnectionException $exception) {
            Log::warning('Could not connect to an AI provider model catalog.', [
                'provider' => $provider,
            ]);

            throw new AiModelCatalogException(
                'Could not connect to the provider. Check your connection and try again.',
                previous: $exception,
            );
        }

        if (! $response->successful()) {
            Log::warning('AI provider model catalog returned an error.', [
                'provider' => $provider,
                'status' => $response->status(),
            ]);

            throw new AiModelCatalogException(
                'Could not load models. Check the API key and provider access, then try again.',
            );
        }

        $data = $response->json();

        if (! is_array($data)) {
            throw new AiModelCatalogException(
                'The provider returned an invalid model list.',
            );
        }

        return $data;
    }

    /**
     * @return array{
     *     id: string,
     *     name: string,
     *     is_free: bool|null,
     *     pricing_label: string|null,
     *     input_price: float|null,
     *     output_price: float|null
     * }
     */
    private function model(
        string $id,
        string $name,
        ?bool $isFree = null,
        ?string $pricingLabel = null,
        ?float $inputPrice = null,
        ?float $outputPrice = null,
    ): array {
        return [
            'id' => $id,
            'name' => $name,
            'is_free' => $isFree,
            'pricing_label' => $pricingLabel,
            'input_price' => $inputPrice,
            'output_price' => $outputPrice,
        ];
    }

    private function displayName(mixed $name, string $id): string
    {
        return is_string($name) && trim($name) !== ''
            ? trim($name).' ('.$id.')'
            : $id;
    }

    private function isQwenImageModel(string $id): bool
    {
        return preg_match('/(?:^|[-_.])(?:vl|omni)(?:[-_.]|$)/i', $id) === 1 ||
            in_array(strtolower($id), ['qwen4-max', 'qwen3.7-plus'], true);
    }

    private function isOpenAiImageModel(string $id): bool
    {
        return preg_match(
            '/\A(?:gpt-(?:4(?:o|\.|-|$)|5|6)|o[134](?:-|$)|chatgpt-4o)/i',
            $id,
        ) === 1 &&
            preg_match(
                '/(?:audio|realtime|transcri|tts|embedding|moderation|search)/i',
                $id,
            ) !== 1;
    }

    private function pricePerMillionTokens(mixed $price): ?float
    {
        return is_numeric($price) ? (float) $price * 1_000_000 : null;
    }

    private function openRouterPricingLabel(
        ?float $inputPrice,
        ?float $outputPrice,
    ): ?string {
        if ($inputPrice === null || $outputPrice === null) {
            return null;
        }

        return '$'.$this->formatPrice($inputPrice).
            ' input / $'.$this->formatPrice($outputPrice).
            ' output per 1M tokens';
    }

    private function formatPrice(float $price): string
    {
        return rtrim(rtrim(number_format($price, 8, '.', ''), '0'), '.');
    }
}
