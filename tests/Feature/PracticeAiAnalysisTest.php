<?php

use App\Models\AiSetting;
use App\Models\Category;
use App\Models\Competition;
use App\Models\Question;
use App\Models\QuestionAnswer;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

it('answers a question from its available options with each configured provider', function (
    string $provider,
    string $model,
    string $endpoint,
    string $authHeader,
    string $authValue,
) {
    Http::preventStrayRequests();

    $competition = Competition::create([
        'name' => 'Junior Maths',
        'slug' => 'junior-maths',
        'is_active' => true,
    ]);
    $category = Category::create([
        'name' => 'Arithmetic',
        'slug' => 'arithmetic',
        'is_active' => true,
    ]);
    $question = Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'Private prompt: What is 5 + 19?',
        'correct_answer' => '24 (must not be sent)',
        'solution' => 'Private reference solution (must not be sent).',
        'status' => 'published',
    ]);
    foreach ([
        ['A', '23', false],
        ['B', '24', true],
        ['C', '25', false],
        ['D', '26', false],
    ] as [$label, $answerText, $isCorrect]) {
        QuestionAnswer::create([
            'question_id' => $question->id,
            'label' => $label,
            'answer_text' => $answerText,
            'is_correct' => $isCorrect,
        ]);
    }

    AiSetting::create([
        'provider' => $provider,
        'model' => $model,
        'api_key' => 'test-provider-secret',
    ]);

    $analysis = [
        'answer_label' => 'B',
        'solution' => "**Result**\n\\[5 + 19 = 24\\]",
        'feedback' => 'Add 19 and 5 to get 24.',
        'steps' => ['\(19 + 1 = 20\)', '\(20 + 4 = 24\)'],
    ];
    $analysisText = json_encode($analysis, JSON_THROW_ON_ERROR);
    $providerResponse = match ($provider) {
        'gemini' => [
            'candidates' => [[
                'content' => ['parts' => [['text' => $analysisText]]],
            ]],
        ],
        'anthropic' => [
            'content' => [['type' => 'text', 'text' => $analysisText]],
        ],
        default => [
            'choices' => [[
                'message' => ['content' => $analysisText],
            ]],
        ],
    };
    Http::fake([
        $endpoint => Http::response($providerResponse),
    ]);

    $response = $this->postJson(route('practice.ai-analysis'), [
        'question_id' => $question->id,
    ]);

    $response
        ->assertOk()
        ->assertJsonPath('analysis.answer_label', 'B')
        ->assertJsonPath('analysis.answer_text', '24')
        ->assertJsonPath('analysis.solution', "**Result**\n\\[5 + 19 = 24\\]")
        ->assertJsonPath('analysis.feedback', 'Add 19 and 5 to get 24.')
        ->assertJsonPath('analysis.steps.1', '\(20 + 4 = 24\)');

    Http::assertSent(function (Request $request) use (
        $provider,
        $endpoint,
        $authHeader,
        $authValue,
        $question,
    ): bool {
        if (
            $request->url() !== $endpoint ||
            ! $request->hasHeader($authHeader, $authValue)
        ) {
            return false;
        }

        $body = $request->data();
        $prompt = match ($provider) {
            'gemini' => $body['contents'][0]['parts'][0]['text'] ?? null,
            'anthropic' => $body['messages'][0]['content'][0]['text'] ?? null,
            default => $body['messages'][1]['content'] ?? null,
        };
        $serializedBody = json_encode($body, JSON_THROW_ON_ERROR);

        return is_string($prompt) &&
            str_contains($prompt, 'Question: '.$question->question_text) &&
            str_contains($prompt, "A) 23\nB) 24\nC) 25\nD) 26") &&
            str_contains($prompt, 'Use LaTeX') &&
            str_contains($prompt, '\frac{numerator}{denominator}') &&
            str_contains($prompt, 'escape every LaTeX backslash in JSON strings') &&
            ! str_contains($prompt, '24 (must not be sent)') &&
            ! str_contains($prompt, 'Private reference solution') &&
            ! str_contains($serializedBody, 'image_url') &&
            ! str_contains($serializedBody, 'inline_data');
    });
})->with([
    'Google Gemini' => [
        'gemini',
        'gemini-2.5-flash',
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
        'x-goog-api-key',
        'test-provider-secret',
    ],
    'Anthropic' => [
        'anthropic',
        'claude-sonnet-4-5',
        'https://api.anthropic.com/v1/messages',
        'x-api-key',
        'test-provider-secret',
    ],
    'Qwen' => [
        'qwen',
        'qwen-vl-plus',
        'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
        'Authorization',
        'Bearer test-provider-secret',
    ],
    'OpenRouter' => [
        'openrouter',
        'openai/gpt-4o-mini',
        'https://openrouter.ai/api/v1/chat/completions',
        'Authorization',
        'Bearer test-provider-secret',
    ],
    'OpenAI' => [
        'openai',
        'gpt-4.1-mini',
        'https://api.openai.com/v1/chat/completions',
        'Authorization',
        'Bearer test-provider-secret',
    ],
]);

it('requires a published question id', function () {
    Http::preventStrayRequests();

    $competition = Competition::create([
        'name' => 'Junior Maths',
        'slug' => 'junior-maths',
        'is_active' => true,
    ]);
    $category = Category::create([
        'name' => 'Arithmetic',
        'slug' => 'arithmetic',
        'is_active' => true,
    ]);
    $question = Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'What is 5 + 19?',
        'correct_answer' => '24',
        'status' => 'published',
    ]);
    AiSetting::create([
        'provider' => 'openai',
        'model' => 'gpt-4.1-mini',
        'api_key' => 'test-provider-secret',
    ]);

    $this->postJson(route('practice.ai-analysis'), [])
        ->assertInvalid(['question_id']);

    $draftQuestion = Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'Draft question',
        'correct_answer' => '0',
        'status' => 'draft',
    ]);

    $this->postJson(route('practice.ai-analysis'), [
        'question_id' => $draftQuestion->id,
    ])->assertInvalid(['question_id']);

    Http::assertNothingSent();
});

it('returns an error when the question has no answer options', function () {
    Http::preventStrayRequests();

    $competition = Competition::create([
        'name' => 'Junior Maths',
        'slug' => 'junior-maths',
        'is_active' => true,
    ]);
    $category = Category::create([
        'name' => 'Arithmetic',
        'slug' => 'arithmetic',
        'is_active' => true,
    ]);
    $question = Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'What is 5 + 19?',
        'correct_answer' => '24',
        'status' => 'published',
    ]);
    AiSetting::create([
        'provider' => 'openai',
        'model' => 'gpt-4.1-mini',
        'api_key' => 'test-provider-secret',
    ]);

    $this->postJson(route('practice.ai-analysis'), [
        'question_id' => $question->id,
    ])
        ->assertStatus(422)
        ->assertJsonPath(
            'message',
            'This question does not have any answer options yet.',
        );

    Http::assertNothingSent();
});

it('does not send the stored correct answer or solution to the AI provider', function () {
    Http::preventStrayRequests();

    $competition = Competition::create([
        'name' => 'Junior Maths',
        'slug' => 'junior-maths',
        'is_active' => true,
    ]);
    $category = Category::create([
        'name' => 'Arithmetic',
        'slug' => 'arithmetic',
        'is_active' => true,
    ]);
    $question = Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'Private prompt: calculate 731 + 842.',
        'correct_answer' => '1573 (private answer)',
        'solution' => '731 + 842 = 1573 (private solution).',
        'status' => 'published',
    ]);
    foreach ([
        ['A', '1572', false],
        ['B', '1573', true],
    ] as [$label, $answerText, $isCorrect]) {
        QuestionAnswer::create([
            'question_id' => $question->id,
            'label' => $label,
            'answer_text' => $answerText,
            'is_correct' => $isCorrect,
        ]);
    }
    AiSetting::create([
        'provider' => 'openai',
        'model' => 'gpt-4.1-mini',
        'api_key' => 'test-provider-secret',
        'include_question' => true,
    ]);
    $analysis = [
        'answer_label' => 'B',
        'solution' => '731 + 842 = 1573.',
        'feedback' => 'The answer is 1573.',
        'steps' => [],
    ];
    Http::fake([
        'https://api.openai.com/v1/chat/completions' => Http::response([
            'choices' => [[
                'message' => [
                    'content' => json_encode($analysis, JSON_THROW_ON_ERROR),
                ],
            ]],
        ]),
    ]);

    $this->postJson(route('practice.ai-analysis'), [
        'question_id' => $question->id,
    ])
        ->assertOk()
        ->assertJsonPath('analysis.answer_label', 'B');

    Http::assertSent(function (Request $request) use ($question): bool {
        $prompt = $request->data()['messages'][1]['content'] ?? null;

        return is_string($prompt) &&
            str_contains($prompt, $question->question_text) &&
            str_contains($prompt, 'A) 1572') &&
            str_contains($prompt, 'B) 1573') &&
            ! str_contains($prompt, 'private answer') &&
            ! str_contains($prompt, 'private solution');
    });
});

it('returns a setup message when no AI provider is configured', function () {
    Http::preventStrayRequests();

    $competition = Competition::create([
        'name' => 'Junior Maths',
        'slug' => 'junior-maths',
        'is_active' => true,
    ]);
    $category = Category::create([
        'name' => 'Arithmetic',
        'slug' => 'arithmetic',
        'is_active' => true,
    ]);
    $question = Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'What is 5 + 19?',
        'correct_answer' => '24',
        'status' => 'published',
    ]);

    $this->postJson(route('practice.ai-analysis'), [
        'question_id' => $question->id,
    ])
        ->assertServiceUnavailable()
        ->assertJsonPath(
            'message',
            'AI analysis is not configured. Please contact the administrator.',
        );

    Http::assertNothingSent();
});

it('does not expose provider errors or credentials to students', function () {
    Http::preventStrayRequests();

    $competition = Competition::create([
        'name' => 'Junior Maths',
        'slug' => 'junior-maths',
        'is_active' => true,
    ]);
    $category = Category::create([
        'name' => 'Arithmetic',
        'slug' => 'arithmetic',
        'is_active' => true,
    ]);
    $question = Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'What is 5 + 19?',
        'correct_answer' => '24',
        'status' => 'published',
    ]);
    foreach ([
        ['A', '23', false],
        ['B', '24', true],
        ['C', '25', false],
        ['D', '26', false],
    ] as [$label, $answerText, $isCorrect]) {
        QuestionAnswer::create([
            'question_id' => $question->id,
            'label' => $label,
            'answer_text' => $answerText,
            'is_correct' => $isCorrect,
        ]);
    }
    AiSetting::create([
        'provider' => 'openai',
        'model' => 'gpt-4.1-mini',
        'api_key' => 'test-provider-secret',
    ]);
    Http::fake([
        'https://api.openai.com/*' => Http::response([
            'error' => ['message' => 'invalid api key test-provider-secret'],
        ], 401),
    ]);

    $response = $this->postJson(route('practice.ai-analysis'), [
        'question_id' => $question->id,
    ]);

    $response
        ->assertStatus(502)
        ->assertJsonPath(
            'message',
            'AI could not solve this question. Please try again.',
        );
    expect($response->getContent())->not->toContain('test-provider-secret');
});
