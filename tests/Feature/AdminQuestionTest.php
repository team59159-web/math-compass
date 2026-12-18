<?php

use App\Models\Admin;
use App\Models\Category;
use App\Models\Competition;
use App\Models\Question;
use App\Models\QuestionAnswer;
use App\Models\QuestionMedia;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('formatted options survive creating and editing a question and are graded by their labels', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);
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
    $fraction = '<p><span data-type="inline-math" data-latex="\frac{1}{2}"></span></p>';
    $payload = [
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question' => '<p>Choose the <strong>fraction</strong>.</p>',
        'options' => [
            'A' => '<p><strong>First</strong><br>option</p>',
            'B' => $fraction,
            'C' => '<p>3<sup>2</sup></p>',
            'D' => 'Legacy plain text',
            'E' => '',
        ],
        'correct_answer' => 'B',
        'year' => 2026,
        'difficulty' => 'easy',
        'status' => 'published',
    ];

    $created = $this->actingAs($admin, 'admin')
        ->postJson(route('admin.questions.store'), $payload)
        ->assertCreated()
        ->assertJsonPath('question.correct_answer', $fraction)
        ->assertJsonPath('question.answers.1.answer_text', $fraction)
        ->assertJsonPath('question.answers.1.is_correct', true)
        ->assertJsonCount(4, 'question.answers');

    $questionId = $created->json('question.id');
    $this->assertDatabaseHas('question_answers', [
        'question_id' => $questionId,
        'label' => 'B',
        'answer_text' => $fraction,
        'is_correct' => true,
    ]);
    $this->assertDatabaseMissing('question_answers', [
        'question_id' => $questionId,
        'label' => 'E',
    ]);

    $payload['options']['E'] = '<p><strong>Updated</strong> <span data-type="inline-math" data-latex="\frac{3}{4}"></span></p>';
    $payload['correct_answer'] = 'E';

    $this->putJson(route('admin.questions.update', $questionId), $payload)
        ->assertOk()
        ->assertJsonPath('question.correct_answer', $payload['options']['E'])
        ->assertJsonPath('question.answers.4.answer_text', $payload['options']['E'])
        ->assertJsonPath('question.answers.4.is_correct', true)
        ->assertJsonCount(5, 'question.answers');

    $this->assertDatabaseHas('questions', [
        'id' => $questionId,
        'correct_answer' => $payload['options']['E'],
    ]);
    $this->assertDatabaseHas('question_answers', [
        'question_id' => $questionId,
        'label' => 'E',
        'answer_text' => $payload['options']['E'],
        'is_correct' => true,
    ]);
    $this->assertDatabaseHas('question_answers', [
        'question_id' => $questionId,
        'label' => 'B',
        'answer_text' => $fraction,
        'is_correct' => false,
    ]);

    $this->get(route('practice'))->assertOk();
    $this->postJson(route('practice.answers.store'), [
        'question_id' => $questionId,
        'selected_option' => 'E',
    ])
        ->assertOk()
        ->assertJsonPath('is_correct', true)
        ->assertJsonPath('correct_option', 'E')
        ->assertJsonPath('score', 1);
});

test('the admin question list shows the latest added question first', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);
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
    $olderQuestion = Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'What is 2 + 2?',
        'correct_answer' => '4',
        'status' => 'published',
    ]);
    $latestQuestion = Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'What is 3 + 3?',
        'correct_answer' => '6',
        'status' => 'draft',
    ]);

    $this->actingAs($admin, 'admin')
        ->get(route('admin.questions.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/AdminControls')
            ->has('questions', 2)
            ->where('questions.0.id', $latestQuestion->id)
            ->where('questions.1.id', $olderQuestion->id));
});

test('an admin can create a question with answers and related media', function () {
    Storage::fake('public');

    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);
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

    $response = $this->actingAs($admin, 'admin')
        ->post(route('admin.questions.store'), [
            'question_number' => 'Junior 2026 / Q-12(a) & Bonus',
            'competition_id' => $competition->id,
            'category_id' => $category->id,
            'question' => 'What is 2 + 2?',
            'options' => [
                'A' => '2',
                'B' => '3',
                'C' => '4',
                'D' => '5',
            ],
            'correct_answer' => '4',
            'solution' => 'Two plus two equals four.',
            'year' => 2026,
            'difficulty' => 'medium',
            'status' => 'published',
            'images' => [
                UploadedFile::fake()->createWithContent(
                    'diagram.png',
                    base64_decode(
                        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
                        true,
                    ) ?: '',
                ),
            ],
            'pdfs' => [
                UploadedFile::fake()->create(
                    'worksheet.pdf',
                    100,
                    'application/pdf',
                ),
            ],
        ]);

    $response
        ->assertCreated()
        ->assertJsonPath('question.question', 'What is 2 + 2?')
        ->assertJsonPath('question.question_number', 'Junior 2026 / Q-12(a) & Bonus')
        ->assertJsonPath('question.correct_answer', '4')
        ->assertJsonPath('question.year', 2026)
        ->assertJsonPath('question.difficulty', 'medium')
        ->assertJsonPath('question.status', 'published')
        ->assertJsonCount(4, 'question.answers')
        ->assertJsonCount(2, 'question.media');

    $question = Question::where('question_text', 'What is 2 + 2?')
        ->firstOrFail();

    $this->assertDatabaseHas('questions', [
        'id' => $question->id,
        'question_number' => 'Junior 2026 / Q-12(a) & Bonus',
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'correct_answer' => '4',
        'year' => 2026,
        'difficulty' => 'medium',
        'status' => 'published',
    ]);
    $this->assertDatabaseHas('question_answers', [
        'question_id' => $question->id,
        'label' => 'C',
        'answer_text' => '4',
        'is_correct' => true,
    ]);
    $this->assertDatabaseCount('question_answers', 4);
    $this->assertDatabaseCount('question_media', 2);

    $image = $question->media()->where('kind', 'image')->firstOrFail();
    $pdf = $question->media()->where('kind', 'pdf')->firstOrFail();

    Storage::disk('public')->assertExists($image->file_path);
    Storage::disk('public')->assertExists($pdf->file_path);
});

test('the question edit page provides links to existing images and PDFs', function () {
    Storage::fake('public');

    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);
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
        'question_number' => 'Paper A / 5(b)',
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'What is 2 + 2?',
        'correct_answer' => '4',
        'status' => 'draft',
    ]);
    $imagePath = "questions/{$question->id}/diagram.png";
    $pdfPath = "questions/{$question->id}/worksheet.pdf";

    Storage::disk('public')->put($imagePath, 'image');
    Storage::disk('public')->put($pdfPath, 'pdf');

    QuestionMedia::create([
        'question_id' => $question->id,
        'kind' => 'image',
        'file_path' => $imagePath,
        'original_name' => 'diagram.png',
        'mime_type' => 'image/png',
        'file_size' => 5,
    ]);
    QuestionMedia::create([
        'question_id' => $question->id,
        'kind' => 'pdf',
        'file_path' => $pdfPath,
        'original_name' => 'worksheet.pdf',
        'mime_type' => 'application/pdf',
        'file_size' => 3,
    ]);

    $this->actingAs($admin, 'admin')
        ->get(route('admin.questions.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/AdminControls')
            ->where('questions.0.question_number', 'Paper A / 5(b)')
            ->where('questions.0.media.0.original_name', 'diagram.png')
            ->where(
                'questions.0.media.0.url',
                Storage::disk('public')->url($imagePath),
            )
            ->where('questions.0.media.1.original_name', 'worksheet.pdf')
            ->where(
                'questions.0.media.1.url',
                Storage::disk('public')->url($pdfPath),
            ));
});

test('question creation rejects a correct answer outside the options', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);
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

    $this->actingAs($admin, 'admin')
        ->post(route('admin.questions.store'), [
            'competition_id' => $competition->id,
            'category_id' => $category->id,
            'question' => 'What is 2 + 2?',
            'options' => [
                'A' => '2',
                'B' => '3',
                'C' => '4',
                'D' => '5',
            ],
            'correct_answer' => '6',
            'year' => 2026,
            'difficulty' => 'easy',
            'status' => 'draft',
        ])
        ->assertSessionHasErrors('correct_answer');

    $this->assertDatabaseCount('questions', 0);
});

test('question creation rejects a non-PDF upload and stores no files', function () {
    Storage::fake('public');

    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);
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

    $this->actingAs($admin, 'admin')
        ->post(route('admin.questions.store'), [
            'competition_id' => $competition->id,
            'category_id' => $category->id,
            'question' => 'What is 2 + 2?',
            'options' => [
                'A' => '2',
                'B' => '3',
                'C' => '4',
                'D' => '5',
            ],
            'correct_answer' => '4',
            'year' => 2026,
            'difficulty' => 'medium',
            'status' => 'draft',
            'pdfs' => [
                UploadedFile::fake()->create(
                    'worksheet.pdf',
                    100,
                    'text/plain',
                ),
            ],
        ])
        ->assertSessionHasErrors('pdfs.0');

    $this->assertDatabaseCount('questions', 0);
    expect(Storage::disk('public')->allFiles())->toBe([]);
});

test('an unauthenticated user cannot create a question', function () {
    $this->post(route('admin.questions.store'), [
        'question' => 'What is 2 + 2?',
    ])
        ->assertRedirect(route('login'));

    $this->assertDatabaseCount('questions', 0);
});

test('an admin can update a question and replace its answers', function (?string $questionNumber) {
    Storage::fake('public');

    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);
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
        'question_number' => 'Old Question No',
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'What is 2 + 2?',
        'correct_answer' => '4',
        'solution' => 'Old solution',
        'status' => 'draft',
    ]);

    foreach (['A' => '2', 'B' => '3', 'C' => '4', 'D' => '5'] as $label => $answer) {
        QuestionAnswer::create([
            'question_id' => $question->id,
            'label' => $label,
            'answer_text' => $answer,
            'is_correct' => $answer === '4',
        ]);
    }

    $removedMediaIds = [];
    foreach (['image' => 'old.png', 'pdf' => 'old.pdf'] as $kind => $filename) {
        $path = "questions/{$question->id}/{$filename}";
        Storage::disk('public')->put($path, 'old file');
        $removedMediaIds[] = QuestionMedia::create([
            'question_id' => $question->id,
            'kind' => $kind,
            'file_path' => $path,
            'original_name' => $filename,
            'mime_type' => $kind === 'image' ? 'image/png' : 'application/pdf',
            'file_size' => 8,
        ])->id;
    }
    $keptPath = "questions/{$question->id}/keep.png";
    Storage::disk('public')->put($keptPath, 'keep image');
    $keptMedia = QuestionMedia::create([
        'question_id' => $question->id,
        'kind' => 'image',
        'file_path' => $keptPath,
        'original_name' => 'keep.png',
        'mime_type' => 'image/png',
        'file_size' => 10,
    ]);

    $response = $this->actingAs($admin, 'admin')
        ->putJson(route('admin.questions.update', $question), [
            'removed_media_ids' => $removedMediaIds,
            'question_number' => $questionNumber,
            'competition_id' => $competition->id,
            'category_id' => $category->id,
            'question' => 'What is 3 + 3?',
            'options' => [
                'A' => '5',
                'B' => '6',
                'C' => '7',
                'D' => '8',
            ],
            'correct_answer' => '6',
            'solution' => 'Three plus three equals six.',
            'year' => 2025,
            'difficulty' => 'hard',
            'status' => 'published',
            'pdfs' => [
                UploadedFile::fake()->create(
                    'updated.pdf',
                    100,
                    'application/pdf',
                ),
            ],
        ]);

    $response
        ->assertOk()
        ->assertJsonPath('question.question', 'What is 3 + 3?')
        ->assertJsonPath('question.question_number', $questionNumber)
        ->assertJsonPath('question.correct_answer', '6')
        ->assertJsonPath('question.year', 2025)
        ->assertJsonPath('question.difficulty', 'hard')
        ->assertJsonPath('question.status', 'published')
        ->assertJsonCount(4, 'question.answers')
        ->assertJsonCount(2, 'question.media')
        ->assertJsonPath('question.media.0.id', $keptMedia->id);

    $this->assertDatabaseHas('questions', [
        'id' => $question->id,
        'question_text' => 'What is 3 + 3?',
        'question_number' => $questionNumber,
        'correct_answer' => '6',
        'solution' => 'Three plus three equals six.',
        'year' => 2025,
        'difficulty' => 'hard',
        'status' => 'published',
    ]);
    $this->assertDatabaseCount('question_answers', 4);
    $this->assertDatabaseHas('question_answers', [
        'question_id' => $question->id,
        'label' => 'B',
        'answer_text' => '6',
        'is_correct' => true,
    ]);
    $this->assertDatabaseMissing('question_answers', [
        'question_id' => $question->id,
        'answer_text' => '4',
    ]);

    $media = QuestionMedia::where('question_id', $question->id)->firstOrFail();
    Storage::disk('public')->assertExists($media->file_path);
    Storage::disk('public')->assertExists($keptPath);
    Storage::disk('public')->assertExists($question->media()->where('kind', 'pdf')->sole()->file_path);
    Storage::disk('public')->assertMissing([
        "questions/{$question->id}/old.png",
        "questions/{$question->id}/old.pdf",
    ]);
    foreach ($removedMediaIds as $mediaId) {
        $this->assertDatabaseMissing('question_media', ['id' => $mediaId]);
    }
})->with([
    'custom text number' => ['Round 2 / Q-3(b) & Bonus'],
    'number can be cleared' => [null],
]);

test('invalid media removal requests preserve uploaded files', function (string $scenario) {
    Storage::fake('public');
    $admin = Admin::create(['name' => 'Admin', 'email' => 'admin@gmail.com', 'password' => '#321']);
    $competition = Competition::create(['name' => 'Junior Maths', 'slug' => 'junior-maths', 'is_active' => true]);
    $category = Category::create(['name' => 'Arithmetic', 'slug' => 'arithmetic', 'is_active' => true]);
    $question = Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'Original question',
        'correct_answer' => '4',
        'status' => 'draft',
    ]);
    $mediaOwner = $scenario === 'foreign' ? Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'Another question',
        'correct_answer' => '4',
        'status' => 'draft',
    ]) : $question;
    $path = "questions/{$mediaOwner->id}/diagram.png";
    Storage::disk('public')->put($path, 'image');
    $media = QuestionMedia::create([
        'question_id' => $mediaOwner->id,
        'kind' => 'image',
        'file_path' => $path,
        'original_name' => 'diagram.png',
        'mime_type' => 'image/png',
        'file_size' => 5,
    ]);
    $removedIds = match ($scenario) {
        'missing' => [$media->id + 1000],
        'duplicate' => [$media->id, $media->id],
        default => [$media->id],
    };

    $response = $this->actingAs($admin, 'admin')->putJson(route('admin.questions.update', $question), [
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question' => 'Changed question',
        'options' => ['A' => '2', 'B' => '4', 'C' => '6', 'D' => '8'],
        'correct_answer' => $scenario === 'invalid-answer' ? 'F' : 'B',
        'year' => 2026,
        'difficulty' => 'easy',
        'status' => 'published',
        'removed_media_ids' => $removedIds,
    ]);

    $response->assertUnprocessable()->assertJsonValidationErrors(
        $scenario === 'invalid-answer' ? 'correct_answer' : 'removed_media_ids.0',
    );
    $this->assertDatabaseHas('question_media', ['id' => $media->id, 'file_path' => $path]);
    $this->assertDatabaseHas('questions', ['id' => $question->id, 'question_text' => 'Original question']);
    Storage::disk('public')->assertExists($path);
})->with(['foreign', 'missing', 'duplicate', 'invalid-answer']);

test('question forms resolve the selected option and validate optional E', function (
    array $extraOptions,
    string $selectedAnswer,
    ?string $expectedAnswer,
    string $action,
) {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);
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
    $options = [...['A' => '2', 'B' => '4', 'C' => '6', 'D' => '8'], ...$extraOptions];
    $payload = [
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question' => 'What is 2 + 2?',
        'options' => $options,
        'correct_answer' => $selectedAnswer,
        'year' => 2026,
        'difficulty' => 'easy',
        'status' => 'published',
    ];
    $question = $action === 'update' ? Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'Old question',
        'correct_answer' => '2',
        'status' => 'draft',
    ]) : null;
    $this->actingAs($admin, 'admin');

    $response = $question === null
        ? $this->postJson(route('admin.questions.store'), $payload)
        : $this->putJson(route('admin.questions.update', $question), $payload);

    if ($expectedAnswer === null) {
        $response->assertUnprocessable()->assertJsonValidationErrors('correct_answer');
        $this->assertDatabaseCount('question_answers', 0);
        $this->assertDatabaseCount('questions', $question === null ? 0 : 1);

        if ($question !== null) {
            $this->assertDatabaseHas('questions', ['id' => $question->id, 'correct_answer' => '2']);
        }

        return;
    }

    $response->assertSuccessful()->assertJsonPath('question.correct_answer', $expectedAnswer);
    $this->assertDatabaseHas('questions', [
        'id' => $response->json('question.id'),
        'correct_answer' => $expectedAnswer,
    ]);
    $this->assertDatabaseHas('question_answers', [
        'question_id' => $response->json('question.id'),
        'label' => strtoupper(trim($selectedAnswer)),
        'answer_text' => $expectedAnswer,
        'is_correct' => true,
    ]);
    $this->assertDatabaseCount('question_answers', ($extraOptions['E'] ?? '') === '' ? 4 : 5);
})->with([
    'B resolves to its answer value' => [[], 'B', '4'],
    'lowercase letter is accepted' => [[], ' b ', '4'],
    'E is accepted as the correct option' => [['E' => '10'], 'E', '10'],
    'empty E is omitted' => [['E' => ''], 'B', '4'],
    'blank E cannot be selected' => [['E' => ''], 'E', null],
    'missing E cannot be selected' => [[], 'E', null],
    'unknown option cannot be selected' => [[], 'F', null],
])->with(['store', 'update']);

test('an admin can delete a question and its related data', function () {
    Storage::fake('public');

    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);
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
        'question_text' => 'What is 2 + 2?',
        'correct_answer' => '4',
        'status' => 'draft',
    ]);
    QuestionAnswer::create([
        'question_id' => $question->id,
        'label' => 'A',
        'answer_text' => '4',
        'is_correct' => true,
    ]);
    $media = QuestionMedia::create([
        'question_id' => $question->id,
        'kind' => 'pdf',
        'file_path' => 'questions/1/worksheet.pdf',
        'original_name' => 'worksheet.pdf',
        'mime_type' => 'application/pdf',
        'file_size' => 100,
    ]);
    Storage::disk('public')->put($media->file_path, 'pdf');

    $this->actingAs($admin, 'admin')
        ->deleteJson(route('admin.questions.destroy', $question))
        ->assertOk()
        ->assertJsonPath('message', 'Question deleted successfully.');

    $this->assertDatabaseMissing('questions', ['id' => $question->id]);
    $this->assertDatabaseMissing('question_answers', [
        'question_id' => $question->id,
    ]);
    $this->assertDatabaseMissing('question_media', [
        'question_id' => $question->id,
    ]);
    Storage::disk('public')->assertMissing($media->file_path);
});
