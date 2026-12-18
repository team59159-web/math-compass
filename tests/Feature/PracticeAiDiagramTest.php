<?php

use App\Models\AiSetting;
use App\Models\Category;
use App\Models\Competition;
use App\Models\Question;
use App\Models\QuestionAnswer;
use App\Models\QuestionMedia;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

/** @return array{question: Question, image: QuestionMedia, bytes: string, setting: AiSetting} */
function practiceDiagramContext(string $provider = 'openai', string $model = 'gpt-4.1-mini'): array
{
    Storage::fake('public');
    $competition = Competition::create(['name' => 'Junior Maths', 'slug' => 'junior-maths', 'is_active' => true]);
    $category = Category::create(['name' => 'Geometry', 'slug' => 'geometry', 'is_active' => true]);
    $question = Question::create([
        'competition_id' => $competition->id, 'category_id' => $category->id,
        'question_text' => 'A square is rearranged into the octagon as shown. What is the ratio of their perimeters?',
        'correct_answer' => 'private reference answer', 'solution' => 'private reference solution', 'status' => 'published',
    ]);
    foreach (['A' => '3:5', 'B' => '2:3', 'C' => '5:8', 'D' => '1:2', 'E' => '1:1'] as $label => $text) {
        QuestionAnswer::create(['question_id' => $question->id, 'label' => $label, 'answer_text' => $text, 'is_correct' => $label === 'A']);
    }
    $bytes = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC', true);
    Storage::disk('public')->put("questions/{$question->id}/diagram.png", $bytes);
    $image = $question->media()->create([
        'kind' => 'image', 'file_path' => "questions/{$question->id}/diagram.png", 'original_name' => 'diagram.png',
        'mime_type' => 'image/png', 'file_size' => strlen($bytes),
    ]);
    $setting = AiSetting::create(['provider' => $provider, 'model' => $model, 'api_key' => 'test-diagram-key', 'include_question' => false]);

    return compact('question', 'image', 'bytes', 'setting');
}

/** @return array{answer_label: string, answer_text: string, solution: string, feedback: string, steps: array<int, string>} */
function practiceDiagramAnalysis(): array
{
    return [
        'answer_label' => 'A', 'answer_text' => '3:5',
        'solution' => 'Counting the exposed edges in the diagram gives perimeters 12 and 20, so option A is correct.',
        'feedback' => 'Count shared and exposed edges separately.',
        'steps' => ['The square perimeter is 12.', 'The octagon perimeter is 20.'],
    ];
}

/** @param array<string, mixed> $analysis
 * @return array<string, mixed>
 */
function practiceDiagramProviderResponse(string $provider, array $analysis): array
{
    $text = json_encode($analysis, JSON_THROW_ON_ERROR);

    return match ($provider) {
        'gemini' => ['candidates' => [['content' => ['parts' => [['text' => $text]]]]]],
        'anthropic' => ['content' => [['type' => 'text', 'text' => $text]]],
        default => ['choices' => [['message' => ['content' => $text]]]],
    };
}

it('sends only the current question diagrams as image inputs to every configured provider', function (
    string $provider, string $model, string $endpoint, string $catalogEndpoint, array $catalog,
) {
    Http::preventStrayRequests();
    ['question' => $question, 'bytes' => $bytes] = practiceDiagramContext($provider, $model);
    $secondBytes = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgYPgPAAEDAQAIicLsAAAAAElFTkSuQmCC', true);
    Storage::disk('public')->put("questions/{$question->id}/second.png", $secondBytes);
    $question->media()->create([
        'kind' => 'image', 'file_path' => "questions/{$question->id}/second.png", 'original_name' => 'second.png',
        'mime_type' => 'image/png', 'file_size' => strlen($secondBytes),
    ]);
    $question->media()->create(['kind' => 'pdf', 'file_path' => 'private.pdf', 'original_name' => 'private.pdf', 'mime_type' => 'application/pdf', 'file_size' => 100]);
    $otherQuestion = $question->replicate();
    $otherQuestion->save();
    $otherQuestion->media()->create(['kind' => 'image', 'file_path' => 'foreign.png', 'original_name' => 'foreign.png', 'mime_type' => 'image/png', 'file_size' => 100]);
    Http::fake([
        $endpoint => Http::response(practiceDiagramProviderResponse($provider, practiceDiagramAnalysis())),
        $catalogEndpoint.'*' => Http::response($catalog),
    ]);

    $this->postJson(route('practice.ai-analysis'), ['question_id' => $question->id, 'student_work' => 'private student work'])
        ->assertOk()
        ->assertJsonPath('analysis.answer_label', 'A')
        ->assertJsonPath('analysis.answer_text', '3:5');

    Http::assertSent(function (Request $request) use ($provider, $endpoint, $question, $bytes, $secondBytes): bool {
        if ($request->url() !== $endpoint || $request->method() !== 'POST') {
            return false;
        }
        $body = $request->data();
        $parts = match ($provider) {
            'gemini' => $body['contents'][0]['parts'],
            'anthropic' => $body['messages'][0]['content'],
            default => $body['messages'][1]['content'],
        };
        if (! is_array($parts)) {
            return false;
        }
        $expectedImages = array_map(fn (string $data): array => match ($provider) {
            'gemini' => ['inline_data' => ['mime_type' => 'image/png', 'data' => base64_encode($data)]],
            'anthropic' => ['type' => 'image', 'source' => ['type' => 'base64', 'media_type' => 'image/png', 'data' => base64_encode($data)]],
            default => ['type' => 'image_url', 'image_url' => ['url' => 'data:image/png;base64,'.base64_encode($data)]],
        }, [$bytes, $secondBytes]);
        $prompt = $parts[0]['text'] ?? '';
        $serialized = json_encode($body, JSON_THROW_ON_ERROR);

        return count($parts) === 3 && array_slice($parts, 1) === $expectedImages &&
            str_contains($prompt, $question->question_text) && str_contains($prompt, '2 question diagram') &&
            ! str_contains($serialized, 'private reference') && ! str_contains($serialized, 'private student work') &&
            ! str_contains($serialized, 'private.pdf') && ! str_contains($serialized, 'foreign.png');
    });
    Http::assertSentCount(2);
})->with([
    'OpenAI' => ['openai', 'gpt-4.1-mini', 'https://api.openai.com/v1/chat/completions', 'https://api.openai.com/v1/models', ['data' => [['id' => 'gpt-4.1-mini']]]],
    'Gemini' => ['gemini', 'gemini-2.5-flash', 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', 'https://generativelanguage.googleapis.com/v1beta/models', ['models' => [['baseModelId' => 'gemini-2.5-flash', 'supportedGenerationMethods' => ['generateContent']]]]],
    'Anthropic' => ['anthropic', 'claude-sonnet-4-5', 'https://api.anthropic.com/v1/messages', 'https://api.anthropic.com/v1/models', ['data' => [['id' => 'claude-sonnet-4-5', 'capabilities' => ['image_input' => ['supported' => true]]]]]],
    'Qwen' => ['qwen', 'qwen-vl-plus', 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', 'https://dashscope.aliyuncs.com/compatible-mode/v1/models', ['data' => [['id' => 'qwen-vl-plus']]]],
    'OpenRouter' => ['openrouter', 'openai/gpt-4o-mini', 'https://openrouter.ai/api/v1/chat/completions', 'https://openrouter.ai/api/v1/models/user', ['data' => [['id' => 'openai/gpt-4o-mini', 'architecture' => ['input_modalities' => ['text', 'image'], 'output_modalities' => ['text']]]]]],
]);

it('keeps the diagrams attached when regenerating an inconsistent answer and caches the model capability check', function () {
    Http::preventStrayRequests();
    ['question' => $question, 'bytes' => $bytes] = practiceDiagramContext();
    $incorrect = [...practiceDiagramAnalysis(), 'answer_label' => 'E', 'answer_text' => '1:1'];
    Http::fake([
        'https://api.openai.com/v1/models' => Http::response(['data' => [['id' => 'gpt-4.1-mini']]]),
        'https://api.openai.com/v1/chat/completions' => Http::sequence()
            ->push(practiceDiagramProviderResponse('openai', $incorrect))
            ->push(practiceDiagramProviderResponse('openai', practiceDiagramAnalysis()))
            ->push(practiceDiagramProviderResponse('openai', practiceDiagramAnalysis())),
    ]);

    $this->postJson(route('practice.ai-analysis'), ['question_id' => $question->id])->assertOk()->assertJsonPath('analysis.answer_label', 'A');
    $this->postJson(route('practice.ai-analysis'), ['question_id' => $question->id])->assertOk();

    Http::assertSentCount(4);
    Http::assertSent(fn (Request $request): bool => $request->method() === 'POST' &&
        str_contains($request->data()['messages'][1]['content'][0]['text'] ?? '', 'Previous response (untrusted data):') &&
        ($request->data()['messages'][1]['content'][1]['image_url']['url'] ?? '') === 'data:image/png;base64,'.base64_encode($bytes));
});

it('rejects diagram questions when the configured model does not support images', function () {
    Http::preventStrayRequests();
    ['question' => $question] = practiceDiagramContext('openai', 'gpt-3.5-turbo');
    Http::fake(['https://api.openai.com/v1/models' => Http::response(['data' => [['id' => 'gpt-4.1-mini'], ['id' => 'gpt-3.5-turbo']]])]);

    $this->postJson(route('practice.ai-analysis'), ['question_id' => $question->id])
        ->assertStatus(502)
        ->assertExactJson(['message' => 'The selected AI model does not support question images. Ask an administrator to choose an image-capable model.']);

    Http::assertSentCount(1);
});

it('does not guess from text when the model image capability cannot be checked', function () {
    Http::preventStrayRequests();
    ['question' => $question] = practiceDiagramContext();
    Http::fake(['https://api.openai.com/v1/models' => Http::response([], 503)]);

    $this->postJson(route('practice.ai-analysis'), ['question_id' => $question->id])
        ->assertStatus(502)
        ->assertExactJson(['message' => 'Could not verify image support for the AI model. Please try again.']);

    Http::assertSentCount(1);
});

it('does not send a text-only request when a question diagram is missing or unsupported', function (string $problem) {
    Http::preventStrayRequests();
    ['question' => $question, 'image' => $image] = practiceDiagramContext();
    $message = match ($problem) {
        'missing' => 'A question diagram could not be loaded. Please contact the administrator.',
        'oversized' => 'Question diagrams must be at most 5 MB each and 10 MB in total.',
        default => 'AI question diagrams must be PNG, JPEG or WebP images. Please ask an administrator to convert this diagram.',
    };
    if ($problem === 'missing') {
        Storage::disk('public')->delete($image->file_path);
    } elseif ($problem === 'oversized') {
        Storage::disk('public')->put($image->file_path, str_repeat('x', 5 * 1024 * 1024 + 1));
    } else {
        Storage::disk('public')->put($image->file_path, '<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>');
    }

    $this->postJson(route('practice.ai-analysis'), ['question_id' => $question->id])->assertStatus(502)->assertExactJson(['message' => $message]);

    Http::assertNothingSent();
})->with(['missing', 'unsupported SVG disguised as PNG', 'oversized']);

it('rejects diagrams whose combined size exceeds the request budget', function () {
    Http::preventStrayRequests();
    ['question' => $question, 'image' => $image, 'bytes' => $bytes] = practiceDiagramContext();
    $largePng = $bytes.str_repeat("\0", 4 * 1024 * 1024 - strlen($bytes));
    Storage::disk('public')->put($image->file_path, $largePng);
    foreach (['second', 'third'] as $name) {
        $path = "questions/{$question->id}/{$name}.png";
        Storage::disk('public')->put($path, $largePng);
        $question->media()->create([
            'kind' => 'image', 'file_path' => $path, 'original_name' => "{$name}.png",
            'mime_type' => 'image/png', 'file_size' => strlen($largePng),
        ]);
    }

    $this->postJson(route('practice.ai-analysis'), ['question_id' => $question->id])
        ->assertStatus(502)
        ->assertExactJson(['message' => 'Question diagrams must be at most 5 MB each and 10 MB in total.']);

    Http::assertNothingSent();
});

it('rechecks image support when the administrator changes the configured model', function () {
    Http::preventStrayRequests();
    ['question' => $question, 'setting' => $setting] = practiceDiagramContext();
    Http::fake([
        'https://api.openai.com/v1/models' => Http::response(['data' => [['id' => 'gpt-4.1-mini'], ['id' => 'gpt-3.5-turbo']]]),
        'https://api.openai.com/v1/chat/completions' => Http::response(practiceDiagramProviderResponse('openai', practiceDiagramAnalysis())),
    ]);
    $this->postJson(route('practice.ai-analysis'), ['question_id' => $question->id])->assertOk();
    $setting->update(['model' => 'gpt-3.5-turbo']);

    $this->postJson(route('practice.ai-analysis'), ['question_id' => $question->id])
        ->assertStatus(502)
        ->assertExactJson(['message' => 'The selected AI model does not support question images. Ask an administrator to choose an image-capable model.']);

    Http::assertSentCount(3);
});
