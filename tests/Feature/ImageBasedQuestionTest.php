<?php

use App\Models\Admin;
use App\Models\AiSetting;
use App\Models\Category;
use App\Models\Competition;
use App\Models\Question;
use App\Models\QuestionMedia;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

/** @return array{admin: Admin, payload: array<string, mixed>} */
function imageQuestionContext(): array
{
    $admin = Admin::create(['name' => 'Admin', 'email' => 'admin@gmail.com', 'password' => '#321']);
    $competition = Competition::create(['name' => 'Junior Maths', 'slug' => 'junior-maths', 'is_active' => true]);
    $category = Category::create(['name' => 'Arithmetic', 'slug' => 'arithmetic', 'is_active' => true]);

    return ['admin' => $admin, 'payload' => [
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_type' => 'image',
        'question_number' => 'JMC 2011 Q1',
        'options' => ['A' => 'A', 'C' => 'C', 'E' => 'E'],
        'correct_answer' => 'E',
        'year' => 2011,
        'difficulty' => 'medium',
        'status' => 'published',
        'solution' => 'A worked explanation.',
    ]];
}

function imageQuestionFile(string $name): UploadedFile
{
    return UploadedFile::fake()->createWithContent($name, base64_decode(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        true,
    ));
}

test('image questions save separate question and solution images with selected labels', function () {
    Storage::fake('public');
    ['admin' => $admin, 'payload' => $payload] = imageQuestionContext();

    $response = $this->actingAs($admin, 'admin')->postJson(route('admin.questions.store'), [
        ...$payload,
        'question_image' => imageQuestionFile('question.png'),
        'solution_image' => imageQuestionFile('solution.png'),
    ]);

    $response->assertCreated()
        ->assertJsonPath('question.question_type', 'image')
        ->assertJsonPath('question.question', '')
        ->assertJsonPath('question.correct_answer', 'E')
        ->assertJsonCount(3, 'question.answers')
        ->assertJsonCount(2, 'question.media');
    $question = Question::findOrFail($response->json('question.id'));
    $this->assertDatabaseHas('questions', ['id' => $question->id, 'question_type' => 'image']);
    $this->assertDatabaseHas('question_answers', ['question_id' => $question->id, 'label' => 'E', 'is_correct' => true]);
    foreach (['question', 'solution'] as $purpose) {
        $media = $question->media()->where('purpose', $purpose)->sole();
        Storage::disk('public')->assertExists($media->file_path);
    }
});

test('image questions retain or replace uploaded images when edited', function (string $action) {
    Storage::fake('public');
    ['admin' => $admin, 'payload' => $payload] = imageQuestionContext();
    $question = Question::create([
        'competition_id' => $payload['competition_id'],
        'category_id' => $payload['category_id'],
        'question_type' => 'image',
        'question_text' => '',
        'correct_answer' => 'E',
        'status' => 'published',
    ]);
    $oldPath = "questions/{$question->id}/old.png";
    Storage::disk('public')->put($oldPath, 'old image');
    $oldMedia = QuestionMedia::create([
        'question_id' => $question->id, 'kind' => 'image', 'purpose' => 'question',
        'file_path' => $oldPath, 'original_name' => 'old.png', 'mime_type' => 'image/png', 'file_size' => 9,
    ]);
    $changes = match ($action) {
        'replace' => ['question_image' => imageQuestionFile('replacement.png')],
        'remove' => ['removed_media_ids' => [$oldMedia->id]],
        'text' => ['question_type' => 'text', 'question' => 'What is 2 + 2?', 'options' => ['A' => '2', 'B' => '4', 'C' => '6', 'D' => '8'], 'correct_answer' => 'B'],
        default => [],
    };

    $response = $this->actingAs($admin, 'admin')->putJson(route('admin.questions.update', $question), [...$payload, ...$changes]);

    if ($action === 'remove') {
        $response->assertUnprocessable()->assertJsonValidationErrors('question_image');
        Storage::disk('public')->assertExists($oldPath);
        $this->assertDatabaseHas('question_media', ['id' => $oldMedia->id]);

        return;
    }

    $response->assertOk()->assertJsonPath('question.question_type', $action === 'text' ? 'text' : 'image');
    if ($action === 'keep') {
        $response->assertJsonPath('question.media.0.id', $oldMedia->id);
        Storage::disk('public')->assertExists($oldPath);
    } else {
        Storage::disk('public')->assertMissing($oldPath);
        $this->assertDatabaseMissing('question_media', ['id' => $oldMedia->id]);
        if ($action === 'replace') {
            $response->assertJsonCount(1, 'question.media')->assertJsonPath('question.media.0.original_name', 'replacement.png');
            Storage::disk('public')->assertExists($question->media()->sole()->file_path);
        } else {
            $response->assertJsonCount(0, 'question.media');
            $this->assertDatabaseHas('questions', ['id' => $question->id, 'question_text' => 'What is 2 + 2?', 'correct_answer' => '4']);
        }
    }
})->with(['keep', 'replace', 'remove', 'text']);

test('invalid image question data returns 422 without storing files', function (string $scenario, string $field) {
    Storage::fake('public');
    ['admin' => $admin, 'payload' => $payload] = imageQuestionContext();
    $payload['question_image'] = imageQuestionFile('question.png');
    $changes = match ($scenario) {
        'missing-image' => ['question_image' => null],
        'invalid-image' => ['question_image' => UploadedFile::fake()->create('bad.txt', 1, 'text/plain')],
        'invalid-solution' => ['solution_image' => UploadedFile::fake()->create('bad.txt', 1, 'text/plain')],
        'unavailable-answer' => ['correct_answer' => 'B'],
        'one-option' => ['options' => ['E' => 'E']],
        'unknown-type' => ['question_type' => 'unknown'],
        'missing-text' => ['question_type' => 'text'],
    };

    $this->actingAs($admin, 'admin')->postJson(route('admin.questions.store'), [...$payload, ...$changes])
        ->assertUnprocessable()->assertJsonValidationErrors($field);

    $this->assertDatabaseCount('questions', 0);
    $this->assertDatabaseCount('question_media', 0);
    expect(Storage::disk('public')->allFiles())->toBe([]);
})->with([
    ['missing-image', 'question_image'],
    ['invalid-image', 'question_image'],
    ['invalid-solution', 'solution_image'],
    ['unavailable-answer', 'correct_answer'],
    ['one-option', 'options'],
    ['unknown-type', 'question_type'],
    ['missing-text', 'question'],
]);

test('practice exposes image questions and checks selected labels', function () {
    Storage::fake('public');
    ['payload' => $payload] = imageQuestionContext();
    $question = Question::create([
        'competition_id' => $payload['competition_id'], 'category_id' => $payload['category_id'],
        'question_type' => 'image', 'question_number' => 'JMC 2011 Q1', 'question_text' => '', 'correct_answer' => 'E', 'status' => 'published',
    ]);
    foreach (['A', 'C', 'E'] as $label) {
        $question->answers()->create(['label' => $label, 'answer_text' => $label, 'is_correct' => $label === 'E']);
    }
    $path = "questions/{$question->id}/question.png";
    Storage::disk('public')->put($path, 'image');
    $question->media()->create(['kind' => 'image', 'purpose' => 'question', 'file_path' => $path, 'original_name' => 'question.png', 'mime_type' => 'image/png', 'file_size' => 5]);

    $this->get(route('practice'))->assertOk()->assertInertia(fn ($page) => $page
        ->component('StudentFrontend/PracticeSession')
        ->where('practiceQuestions.0.question_type', 'image')
        ->where('practiceQuestions.0.media.0.purpose', 'question')
        ->has('practiceQuestions.0.answers', 3)
        ->missing('practiceQuestions.0.answers.0.is_correct'));
    $this->postJson(route('practice.answers.store'), ['question_id' => $question->id, 'selected_option' => 'E'])
        ->assertOk()->assertJsonPath('is_correct', true)->assertJsonPath('score', 1);
});

test('image questions do not send uploaded files to external AI providers', function () {
    Http::preventStrayRequests();
    ['payload' => $payload] = imageQuestionContext();
    $question = Question::create([
        'competition_id' => $payload['competition_id'], 'category_id' => $payload['category_id'],
        'question_type' => 'image', 'question_text' => '', 'correct_answer' => 'E', 'status' => 'published',
    ]);
    AiSetting::create(['provider' => 'openai', 'model' => 'test-model', 'api_key' => 'test-key']);

    $this->postJson(route('practice.ai-analysis'), ['question_id' => $question->id])
        ->assertUnprocessable()->assertJsonPath('message', 'AI analysis is not enabled for image-based questions.');

    Http::assertNothingSent();
});
