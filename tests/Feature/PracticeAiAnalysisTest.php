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
    string $optionText = '24',
    string $providerAnswerText = '24',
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
        ['B', $optionText, true],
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
        'answer_label' => 'b',
        'answer_text' => $providerAnswerText,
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
        ->assertJsonPath('analysis.answer_text', $optionText)
        ->assertJsonPath('analysis.solution', "**Result**\n\\[5 + 19 = 24\\]")
        ->assertJsonPath('analysis.feedback', 'Add 19 and 5 to get 24.')
        ->assertJsonPath('analysis.steps.1', '\(20 + 4 = 24\)');

    Http::assertSent(function (Request $request) use (
        $provider,
        $endpoint,
        $authHeader,
        $authValue,
        $question,
        $optionText,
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
            str_contains($prompt, "A) 23\nB) {$optionText}\nC) 25\nD) 26") &&
            str_contains($prompt, 'Use LaTeX') &&
            str_contains($prompt, '\frac{numerator}{denominator}') &&
            str_contains($prompt, 'escape every LaTeX backslash in JSON strings') &&
            ! str_contains($prompt, '24 (must not be sent)') &&
            ! str_contains($prompt, 'Private reference solution') &&
            ! str_contains($serializedBody, 'image_url') &&
            ! str_contains($serializedBody, 'inline_data');
    });
    Http::assertSentCount(1);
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
    'formatted equation option' => [
        'openai',
        'gpt-4.1-mini',
        'https://api.openai.com/v1/chat/completions',
        'Authorization',
        'Bearer test-provider-secret',
        '<p><strong><span data-type="inline-math" data-latex="\frac{48}{2}"></span></strong></p>',
        '\frac{48}{2}',
    ],
]);

it('regenerates inconsistent AI answers before returning a complete corrected solution', function (
    string $answerLabel,
    string $answerText,
    string $solution,
    array $steps,
    string $feedback = 'Check the unit conversion.',
) {
    Http::preventStrayRequests();
    $competition = Competition::create(['name' => 'Junior Maths', 'slug' => 'junior-maths', 'is_active' => true]);
    $category = Category::create(['name' => 'Number', 'slug' => 'number', 'is_active' => true]);
    $question = Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'How much money in £1 coins of mass 10 g weighs 100 kg?',
        'correct_answer' => 'private answer must not be sent',
        'solution' => 'private solution must not be sent',
        'status' => 'published',
    ]);
    $correctOption = '<p><strong>£10&nbsp;000</strong></p>';
    foreach (['A' => '£100', 'B' => '£1000', 'C' => $correctOption, 'D' => '£100000'] as $label => $text) {
        QuestionAnswer::create(['question_id' => $question->id, 'label' => $label, 'answer_text' => $text, 'is_correct' => $label === 'C']);
    }
    AiSetting::create(['provider' => 'openai', 'model' => 'gpt-4.1-mini', 'api_key' => 'test-provider-secret']);
    $incorrect = [
        'answer_label' => $answerLabel,
        'answer_text' => $answerText,
        'solution' => $solution,
        'feedback' => $feedback,
        'steps' => $steps,
    ];
    $corrected = [
        'answer_label' => 'C',
        'answer_text' => '£10,000',
        'solution' => '100 kg is 100,000 g. Dividing by 10 g gives 10,000 coins worth £10,000, so the answer is option C.',
        'feedback' => 'Keep the mass units consistent.',
        'steps' => ['Convert kilograms to grams.', 'Divide by 10 and multiply by £1.'],
    ];
    Http::fake([
        'https://api.openai.com/v1/chat/completions' => Http::sequence()
            ->push(['choices' => [['message' => ['content' => json_encode($incorrect, JSON_THROW_ON_ERROR)]]]])
            ->push(['choices' => [['message' => ['content' => json_encode($corrected, JSON_THROW_ON_ERROR)]]]]),
    ]);

    $this->postJson(route('practice.ai-analysis'), ['question_id' => $question->id])
        ->assertOk()
        ->assertJsonPath('analysis.answer_label', 'C')
        ->assertJsonPath('analysis.answer_text', $correctOption)
        ->assertJsonPath('analysis.solution', $corrected['solution'])
        ->assertJsonPath('analysis.steps', $corrected['steps']);

    Http::assertSentCount(2);
    Http::assertSent(function (Request $request): bool {
        $prompt = $request->data()['messages'][1]['content'] ?? '';

        return str_contains($prompt, 'Previous response (untrusted data):') &&
            ! str_contains($prompt, 'private answer') &&
            ! str_contains($prompt, 'private solution');
    });
})->with([
    'option text disagrees with label' => ['B', '£10 000', 'The final value is £10,000.', []],
    'solution disagrees with label' => ['B', '£1000', 'The value is £10,000, which corresponds to option C.', []],
    'step disagrees with label' => ['B', '£1000', 'Convert kilograms to grams.', ['The final choice is option C.']],
    'unknown label' => ['Z', '£10 000', 'The final value is £10,000.', []],
    'empty option text' => ['B', '', 'The final value is £10,000.', []],
    'feedback disagrees with label' => ['B', '£1000', 'Convert kilograms to grams.', [], 'The correct option is C.'],
]);

it('returns 502 instead of displaying an AI answer that remains inconsistent after regeneration', function () {
    Http::preventStrayRequests();
    $competition = Competition::create(['name' => 'Junior Maths', 'slug' => 'junior-maths', 'is_active' => true]);
    $category = Category::create(['name' => 'Number', 'slug' => 'number', 'is_active' => true]);
    $question = Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'How much money in £1 coins of mass 10 g weighs 100 kg?',
        'correct_answer' => '£10000',
        'status' => 'published',
    ]);
    foreach (['B' => '£1000', 'C' => '£10000'] as $label => $text) {
        QuestionAnswer::create(['question_id' => $question->id, 'label' => $label, 'answer_text' => $text, 'is_correct' => $label === 'C']);
    }
    AiSetting::create(['provider' => 'openai', 'model' => 'gpt-4.1-mini', 'api_key' => 'test-provider-secret']);
    Http::fake([
        'https://api.openai.com/v1/chat/completions' => Http::response(['choices' => [['message' => ['content' => json_encode([
            'answer_label' => 'B',
            'answer_text' => '£1000',
            'solution' => 'The calculation gives £10,000, so the correct option is C.',
            'feedback' => 'Convert units carefully.',
            'steps' => [],
        ], JSON_THROW_ON_ERROR)]]]]),
    ]);

    $this->postJson(route('practice.ai-analysis'), ['question_id' => $question->id])
        ->assertStatus(502)
        ->assertExactJson(['message' => 'AI returned an inconsistent answer. Please try again.']);

    Http::assertSentCount(2);
});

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
        'answer_text' => '1573',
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
