<?php

use App\Models\Admin;
use App\Models\AiSetting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

test('guests are redirected away from AI settings', function () {
    $this->get(route('admin.settings.index'))
        ->assertRedirect(route('login'));
});

test('guests cannot save AI credentials', function () {
    $this->put(route('admin.settings.update'), [
        'provider' => 'gemini',
        'model' => 'gemini-2.5-flash',
        'api_key' => 'test-gemini-key',
    ])->assertRedirect(route('login'));

    $this->assertDatabaseCount('ai_settings', 0);
});

test('new AI settings use question context by default', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@example.com',
        'password' => '#321',
    ]);

    $this->actingAs($admin, 'admin')
        ->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Settings'));
});

test('settings page renders provider details without exposing the saved key', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@example.com',
        'password' => '#321',
    ]);
    $apiKey = 'test-gemini-secret';
    $setting = AiSetting::create([
        'provider' => 'gemini',
        'model' => 'gemini-2.5-flash',
        'api_key' => $apiKey,
    ]);

    $response = $this->actingAs($admin, 'admin')
        ->get(route('admin.settings.index'));

    $response
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Settings')
            ->where('currentProvider', 'gemini')
            ->where('currentModel', 'gemini-2.5-flash')
            ->where('hasApiKey', true)
            ->where('aiProviders.gemini.name', 'Google Gemini')
            ->where(
                'aiProviders.gemini.key_url',
                'https://aistudio.google.com/app/apikey',
            ));

    expect($response->getContent())->not->toContain($apiKey);
    expect($setting->toArray())->not->toHaveKey('api_key');
});

test('admins can save an encrypted AI provider key and selected model', function () {
    Http::preventStrayRequests();
    Http::fake([
        'https://api.openai.com/v1/models' => Http::response([
            'data' => [
                ['id' => 'gpt-4.1-mini'],
            ],
        ]),
    ]);

    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@example.com',
        'password' => '#321',
    ]);
    $apiKey = 'test-openai-secret';

    $this->actingAs($admin, 'admin')
        ->postJson(route('admin.settings.models'), [
            'provider' => 'openai',
            'api_key' => $apiKey,
        ])
        ->assertOk()
        ->assertJsonPath('models.0.id', 'gpt-4.1-mini');

    $this->actingAs($admin, 'admin')
        ->put(route('admin.settings.update'), [
            'provider' => 'openai',
            'model' => 'gpt-4.1-mini',
            'include_question' => false,
            'api_key' => $apiKey,
        ])
        ->assertRedirect(route('admin.settings.index'));

    $setting = AiSetting::query()->firstOrFail();

    expect($setting->provider)->toBe('openai');
    expect($setting->model)->toBe('gpt-4.1-mini');
    expect($setting->include_question)->toBeTrue();
    expect($setting->api_key)->toBe($apiKey);
    expect(DB::table('ai_settings')->value('api_key'))->not->toBe($apiKey);
});

test('admins can change models without replacing their saved provider key', function () {
    Http::preventStrayRequests();

    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@example.com',
        'password' => '#321',
    ]);
    $apiKey = 'test-gemini-secret';
    AiSetting::create([
        'provider' => 'gemini',
        'model' => 'gemini-2.5-flash',
        'api_key' => $apiKey,
    ]);
    Http::fake([
        'https://generativelanguage.googleapis.com/v1beta/models*' => Http::response([
            'models' => [
                [
                    'baseModelId' => 'gemini-2.5-flash',
                    'displayName' => 'Gemini 2.5 Flash',
                    'supportedGenerationMethods' => ['generateContent'],
                ],
                [
                    'baseModelId' => 'gemini-2.5-pro',
                    'displayName' => 'Gemini 2.5 Pro',
                    'supportedGenerationMethods' => ['generateContent'],
                ],
            ],
        ]),
    ]);

    $this->actingAs($admin, 'admin')
        ->postJson(route('admin.settings.models'), [
            'provider' => 'gemini',
        ])
        ->assertOk();

    $this->actingAs($admin, 'admin')
        ->put(route('admin.settings.update'), [
            'provider' => 'gemini',
            'model' => 'gemini-2.5-pro',
            'include_question' => true,
            'api_key' => '',
        ])
        ->assertRedirect(route('admin.settings.index'));

    $setting = AiSetting::query()->firstOrFail();

    expect($setting->model)->toBe('gemini-2.5-pro');
    expect($setting->api_key)->toBe($apiKey);
});

test('question context stays enabled when saving AI settings', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@example.com',
        'password' => '#321',
    ]);
    $setting = AiSetting::create([
        'provider' => 'gemini',
        'model' => 'gemini-2.5-flash',
        'api_key' => 'test-gemini-secret',
        'include_question' => false,
    ]);
    Cache::flush();

    $this->actingAs($admin, 'admin')
        ->put(route('admin.settings.update'), [
            'provider' => 'gemini',
            'model' => 'gemini-2.5-flash',
            'include_question' => false,
            'api_key' => '',
        ])
        ->assertRedirect(route('admin.settings.index'));

    expect($setting->fresh()->include_question)->toBeTrue();

    $this->actingAs($admin, 'admin')
        ->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Settings'));
});

test('admins must load models before saving with a replacement API key', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@example.com',
        'password' => '#321',
    ]);
    $setting = AiSetting::create([
        'provider' => 'gemini',
        'model' => 'gemini-2.5-flash',
        'api_key' => 'test-gemini-secret',
        'include_question' => true,
    ]);
    Cache::flush();

    $this->actingAs($admin, 'admin')
        ->put(route('admin.settings.update'), [
            'provider' => 'gemini',
            'model' => 'gemini-2.5-flash',
            'include_question' => false,
            'api_key' => 'replacement-gemini-secret',
        ])
        ->assertSessionHasErrors('model');

    expect($setting->fresh()->include_question)->toBeTrue();
    expect($setting->fresh()->api_key)->toBe('test-gemini-secret');
});

test('admins must provide a new key when switching AI providers', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@example.com',
        'password' => '#321',
    ]);
    AiSetting::create([
        'provider' => 'gemini',
        'model' => 'gemini-2.5-flash',
        'api_key' => 'test-gemini-secret',
    ]);

    $this->actingAs($admin, 'admin')
        ->put(route('admin.settings.update'), [
            'provider' => 'openai',
            'model' => 'gpt-4.1-mini',
            'include_question' => true,
            'api_key' => '',
        ])
        ->assertSessionHasErrors('api_key');

    expect(AiSetting::query()->firstOrFail()->provider)->toBe('gemini');
});

test('admins cannot save a model that does not belong to the selected provider', function () {
    Http::preventStrayRequests();

    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@example.com',
        'password' => '#321',
    ]);
    Http::fake([
        'https://generativelanguage.googleapis.com/v1beta/models*' => Http::response([
            'models' => [
                [
                    'baseModelId' => 'gemini-2.5-flash',
                    'displayName' => 'Gemini 2.5 Flash',
                    'supportedGenerationMethods' => ['generateContent'],
                ],
            ],
        ]),
    ]);

    $this->actingAs($admin, 'admin')
        ->postJson(route('admin.settings.models'), [
            'provider' => 'gemini',
            'api_key' => 'test-gemini-secret',
        ])
        ->assertOk();

    $this->actingAs($admin, 'admin')
        ->put(route('admin.settings.update'), [
            'provider' => 'gemini',
            'model' => 'gpt-4.1-mini',
            'include_question' => true,
            'api_key' => 'test-gemini-secret',
        ])
        ->assertSessionHasErrors('model');

    $this->assertDatabaseCount('ai_settings', 0);
});
