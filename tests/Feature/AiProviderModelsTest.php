<?php

use App\Models\Admin;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

test('admins can discover image-capable models from each provider', function (
    string $provider,
    string $endpoint,
    array $catalogResponse,
    array $expectedModelIds,
    string $authHeader,
    string $apiKey,
) {
    Http::preventStrayRequests();
    Http::fake([
        $endpoint.'*' => Http::response($catalogResponse),
    ]);

    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@example.com',
        'password' => '#321',
    ]);

    $response = $this->actingAs($admin, 'admin')
        ->postJson(route('admin.settings.models'), [
            'provider' => $provider,
            'api_key' => $apiKey,
        ])
        ->assertOk()
        ->assertJsonCount(count($expectedModelIds), 'models');

    foreach ($expectedModelIds as $index => $expectedModelId) {
        $response->assertJsonPath("models.{$index}.id", $expectedModelId);
    }

    if ($provider === 'openrouter') {
        $response
            ->assertJsonPath('models.0.is_free', true)
            ->assertJsonPath('models.0.pricing_label', 'Free')
            ->assertJsonPath('models.1.is_free', false)
            ->assertJsonPath(
                'models.1.pricing_label',
                '$0.1 input / $0.5 output per 1M tokens',
            )
            ->assertJsonPath('models.2.is_free', null)
            ->assertJsonPath('models.2.pricing_label', null);
    }

    expect($response->getContent())->not->toContain($apiKey);

    $authValue = $authHeader === 'Authorization'
        ? 'Bearer '.$apiKey
        : $apiKey;

    Http::assertSent(fn (Request $request): bool => str_starts_with(
        $request->url(),
        $endpoint,
    ) && $request->hasHeader($authHeader, $authValue));
})->with([
    'Gemini' => [
        'gemini',
        'https://generativelanguage.googleapis.com/v1beta/models',
        [
            'models' => [
                [
                    'baseModelId' => 'gemini-2.5-flash',
                    'displayName' => 'Gemini 2.5 Flash',
                    'supportedGenerationMethods' => ['generateContent'],
                ],
                [
                    'baseModelId' => 'text-embedding-004',
                    'displayName' => 'Text Embedding 004',
                    'supportedGenerationMethods' => ['embedContent'],
                ],
            ],
        ],
        ['gemini-2.5-flash'],
        'x-goog-api-key',
        'test-gemini-secret',
    ],
    'Anthropic' => [
        'anthropic',
        'https://api.anthropic.com/v1/models',
        [
            'data' => [
                [
                    'id' => 'claude-sonnet-4-5',
                    'display_name' => 'Claude Sonnet 4.5',
                    'capabilities' => [
                        'image_input' => ['supported' => true],
                    ],
                ],
                [
                    'id' => 'claude-text-only',
                    'display_name' => 'Claude Text Only',
                    'capabilities' => [
                        'image_input' => ['supported' => false],
                    ],
                ],
            ],
        ],
        ['claude-sonnet-4-5'],
        'x-api-key',
        'test-anthropic-secret',
    ],
    'Qwen' => [
        'qwen',
        'https://dashscope.aliyuncs.com/compatible-mode/v1/models',
        [
            'data' => [
                ['id' => 'qwen-vl-plus'],
                ['id' => 'qwen-plus'],
            ],
        ],
        ['qwen-vl-plus'],
        'Authorization',
        'test-qwen-secret',
    ],
    'OpenRouter' => [
        'openrouter',
        'https://openrouter.ai/api/v1/models/user',
        [
            'data' => [
                [
                    'id' => 'provider/paid-vision',
                    'name' => 'Paid Vision',
                    'architecture' => [
                        'input_modalities' => ['text', 'image'],
                        'output_modalities' => ['text'],
                    ],
                    'pricing' => [
                        'prompt' => '0.0000001',
                        'completion' => '0.0000005',
                    ],
                ],
                [
                    'id' => 'provider/free-vision:free',
                    'name' => 'Free Vision',
                    'architecture' => [
                        'input_modalities' => ['text', 'image'],
                        'output_modalities' => ['text'],
                    ],
                    'pricing' => [
                        'prompt' => '0',
                        'completion' => '0',
                    ],
                ],
                [
                    'id' => 'provider/unpriced-vision',
                    'name' => 'Unpriced Vision',
                    'architecture' => [
                        'input_modalities' => ['text', 'image'],
                        'output_modalities' => ['text'],
                    ],
                ],
                [
                    'id' => 'provider/text-only',
                    'name' => 'Text Only',
                    'architecture' => [
                        'input_modalities' => ['text'],
                        'output_modalities' => ['text'],
                    ],
                    'pricing' => [
                        'prompt' => '0',
                        'completion' => '0',
                    ],
                ],
            ],
        ],
        [
            'provider/free-vision:free',
            'provider/paid-vision',
            'provider/unpriced-vision',
        ],
        'Authorization',
        'test-openrouter-secret',
    ],
    'OpenAI' => [
        'openai',
        'https://api.openai.com/v1/models',
        [
            'data' => [
                ['id' => 'gpt-4.1-mini'],
                ['id' => 'gpt-4-turbo'],
                ['id' => 'gpt-4o-audio-preview'],
                ['id' => 'text-embedding-3-small'],
            ],
        ],
        ['gpt-4-turbo', 'gpt-4.1-mini'],
        'Authorization',
        'test-openai-secret',
    ],
]);

test('guests cannot discover provider models', function () {
    $this->postJson(route('admin.settings.models'), [
        'provider' => 'openai',
        'api_key' => 'test-openai-secret',
    ])->assertUnauthorized();
});

test('model discovery requires a configured or submitted provider key', function () {
    Http::preventStrayRequests();

    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@example.com',
        'password' => '#321',
    ]);

    $this->actingAs($admin, 'admin')
        ->postJson(route('admin.settings.models'), [
            'provider' => 'openai',
        ])
        ->assertUnprocessable()
        ->assertJsonPath('message', 'Enter an API key before loading models.');
});
