<?php

use App\Models\Admin;
use App\Models\Category;
use App\Models\Competition;
use App\Models\Question;
use App\Models\QuestionMedia;
use Illuminate\Support\Facades\Storage;

/** @return array{admin: Admin, question: Question, media: QuestionMedia} */
function questionMediaContext(string $kind = 'image', ?string $purpose = null): array
{
    $admin = Admin::create(['name' => 'Admin', 'email' => 'admin@gmail.com', 'password' => '#321']);
    $competition = Competition::create(['name' => 'Junior Maths', 'slug' => 'junior-maths', 'is_active' => true]);
    $category = Category::create(['name' => 'Arithmetic', 'slug' => 'arithmetic', 'is_active' => true]);
    $question = Question::create([
        'competition_id' => $competition->id, 'category_id' => $category->id,
        'question_type' => $purpose === 'question' ? 'image' : 'text',
        'question_text' => 'What is 2 + 2?', 'correct_answer' => '4', 'status' => 'published',
    ]);
    $path = "questions/{$question->id}/uploaded.".($kind === 'pdf' ? 'pdf' : 'png');
    Storage::disk('public')->put($path, 'uploaded file');
    $media = $question->media()->create([
        'kind' => $kind, 'purpose' => $purpose, 'file_path' => $path,
        'original_name' => basename($path), 'mime_type' => $kind === 'pdf' ? 'application/pdf' : 'image/png', 'file_size' => 13,
    ]);

    return compact('admin', 'question', 'media');
}

test('removing uploaded media deletes it immediately and preserves other files', function (string $kind, ?string $purpose) {
    Storage::fake('public');
    ['admin' => $admin, 'question' => $question, 'media' => $media] = questionMediaContext($kind, $purpose);
    $keptPath = "questions/{$question->id}/keep.pdf";
    Storage::disk('public')->put($keptPath, 'keep file');
    $keptMedia = $question->media()->create([
        'kind' => 'pdf', 'file_path' => $keptPath, 'original_name' => 'keep.pdf', 'mime_type' => 'application/pdf', 'file_size' => 9,
    ]);

    $this->actingAs($admin, 'admin')->deleteJson(route('admin.questions.media.destroy', [$question, $media]))
        ->assertOk()->assertJsonPath('message', 'File removed successfully.')
        ->assertJsonPath('question_status', $purpose === 'question' ? 'draft' : 'published');

    $this->assertDatabaseMissing('question_media', ['id' => $media->id]);
    $this->assertDatabaseHas('question_media', ['id' => $keptMedia->id]);
    $this->assertDatabaseHas('questions', ['id' => $question->id, 'status' => $purpose === 'question' ? 'draft' : 'published']);
    Storage::disk('public')->assertMissing($media->file_path);
    Storage::disk('public')->assertExists($keptPath);
})->with([
    'related image' => ['image', null],
    'solution image' => ['image', 'solution'],
    'question image' => ['image', 'question'],
    'PDF' => ['pdf', null],
]);

test('media deletion without an admin session returns 401 and preserves the file', function () {
    Storage::fake('public');
    ['question' => $question, 'media' => $media] = questionMediaContext();

    $this->deleteJson(route('admin.questions.media.destroy', [$question, $media]))->assertUnauthorized();

    $this->assertDatabaseHas('question_media', ['id' => $media->id]);
    Storage::disk('public')->assertExists($media->file_path);
});

test('media deletion under the wrong question returns 404 and preserves the file', function () {
    Storage::fake('public');
    ['admin' => $admin, 'question' => $question, 'media' => $media] = questionMediaContext();
    $otherQuestion = Question::create($question->only(['competition_id', 'category_id', 'question_text', 'correct_answer', 'status']));

    $this->actingAs($admin, 'admin')->deleteJson(route('admin.questions.media.destroy', [$otherQuestion, $media]))->assertNotFound();

    $this->assertDatabaseHas('question_media', ['id' => $media->id]);
    Storage::disk('public')->assertExists($media->file_path);
});
