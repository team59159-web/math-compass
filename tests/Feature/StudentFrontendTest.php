<?php

use App\Models\Category;
use App\Models\Competition;
use App\Models\Question;
use App\Models\QuestionAnswer;
use App\Models\QuestionMedia;
use Illuminate\Support\Facades\Storage;

test('home renders the student frontend', function () {
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('StudentFrontend/Home'));
});

test('practice route renders the practice session ui', function () {
    $this->get(route('practice'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('StudentFrontend/PracticeSession'));
});

test('competitions page lists active competitions and their published categories', function () {
    $juniorCompetition = Competition::create([
        'name' => 'Junior Maths Challenge',
        'slug' => 'junior-maths-challenge',
        'is_active' => true,
    ]);
    Competition::create([
        'name' => 'Senior Maths Challenge',
        'slug' => 'senior-maths-challenge',
        'is_active' => true,
    ]);
    $inactiveCompetition = Competition::create([
        'name' => 'Archived Maths Challenge',
        'slug' => 'archived-maths-challenge',
        'is_active' => false,
    ]);
    $algebra = Category::create([
        'name' => 'Algebra',
        'slug' => 'algebra',
        'is_active' => true,
    ]);
    $geometry = Category::create([
        'name' => 'Geometry',
        'slug' => 'geometry',
        'is_active' => true,
    ]);
    $inactiveCategory = Category::create([
        'name' => 'Archived',
        'slug' => 'archived',
        'is_active' => false,
    ]);

    foreach ([1, 2] as $number) {
        Question::create([
            'competition_id' => $juniorCompetition->id,
            'category_id' => $algebra->id,
            'question_text' => "Published algebra question {$number}",
            'correct_answer' => '1',
            'status' => 'published',
        ]);
    }

    Question::create([
        'competition_id' => $juniorCompetition->id,
        'category_id' => $geometry->id,
        'question_text' => 'Draft geometry question',
        'correct_answer' => '1',
        'status' => 'draft',
    ]);
    Question::create([
        'competition_id' => $juniorCompetition->id,
        'category_id' => $inactiveCategory->id,
        'question_text' => 'Question in an inactive category',
        'correct_answer' => '1',
        'status' => 'published',
    ]);
    Question::create([
        'competition_id' => $inactiveCompetition->id,
        'category_id' => $algebra->id,
        'question_text' => 'Question in an inactive competition',
        'correct_answer' => '1',
        'status' => 'published',
    ]);

    $this->get(route('competitions'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('StudentFrontend/Competitions')
            ->has('competitions', 2)
            ->where('competitions.0.name', 'Junior Maths Challenge')
            ->has('competitions.0.categories', 1)
            ->where('competitions.0.categories.0.name', 'Algebra')
            ->where('competitions.1.name', 'Senior Maths Challenge')
            ->has('competitions.1.categories', 0));
});

test('practice route only shows questions for the selected competition and category', function () {
    $selectedCompetition = Competition::create([
        'name' => 'Senior Maths Challenge',
        'slug' => 'senior-maths-challenge',
        'is_active' => true,
    ]);
    $otherCompetition = Competition::create([
        'name' => 'Junior Maths Challenge',
        'slug' => 'junior-maths-challenge',
        'is_active' => true,
    ]);
    $selectedCategory = Category::create([
        'name' => 'Geometry',
        'slug' => 'geometry',
        'is_active' => true,
    ]);
    $otherCategory = Category::create([
        'name' => 'Algebra',
        'slug' => 'algebra',
        'is_active' => true,
    ]);

    foreach ([
        [
            'competition_id' => $selectedCompetition->id,
            'category_id' => $selectedCategory->id,
            'question_text' => 'Selected competition and category question',
        ],
        [
            'competition_id' => $otherCompetition->id,
            'category_id' => $selectedCategory->id,
            'question_text' => 'Question from another competition',
        ],
        [
            'competition_id' => $selectedCompetition->id,
            'category_id' => $otherCategory->id,
            'question_text' => 'Question from another category',
        ],
    ] as $questionData) {
        Question::create([
            ...$questionData,
            'correct_answer' => '1',
            'status' => 'published',
        ]);
    }

    $this->get(route('practice', [
        'competition_id' => $selectedCompetition->id,
        'category_id' => $selectedCategory->id,
    ]))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('StudentFrontend/PracticeSession')
            ->where('selectedCompetitionId', $selectedCompetition->id)
            ->where('selectedCategoryId', $selectedCategory->id)
            ->has('practiceQuestions', 1)
            ->where(
                'practiceQuestions.0.question',
                'Selected competition and category question',
            ));
});

test('practice route provides published filtered question data', function () {
    Storage::fake('public');

    $competition = Competition::create([
        'name' => 'Junior Maths',
        'slug' => 'junior-maths',
        'is_active' => true,
    ]);
    $category = Category::create([
        'name' => 'Algebra',
        'slug' => 'algebra',
        'is_active' => true,
    ]);
    $question = Question::create([
        'question_number' => 'Junior Paper A / Q-5(b)',
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'Solve x² - 5x + 6 = 0',
        'correct_answer' => 'x = 2 or x = 3',
        'solution' => 'Factorise the expression.',
        'year' => 2013,
        'difficulty' => 'medium',
        'status' => 'published',
    ]);
    Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'Excluded by year',
        'correct_answer' => '10',
        'year' => 2015,
        'difficulty' => 'medium',
        'status' => 'published',
    ]);
    Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'Excluded by status',
        'correct_answer' => '10',
        'year' => 2013,
        'difficulty' => 'medium',
        'status' => 'draft',
    ]);
    QuestionAnswer::create([
        'question_id' => $question->id,
        'label' => 'A',
        'answer_text' => 'x = 1',
        'is_correct' => false,
    ]);
    QuestionAnswer::create([
        'question_id' => $question->id,
        'label' => 'C',
        'answer_text' => 'x = 2 or x = 3',
        'is_correct' => true,
    ]);
    $media = QuestionMedia::create([
        'question_id' => $question->id,
        'kind' => 'pdf',
        'file_path' => "questions/{$question->id}/solution.pdf",
        'original_name' => 'solution.pdf',
        'mime_type' => 'application/pdf',
        'file_size' => 100,
    ]);
    Storage::disk('public')->put($media->file_path, 'pdf');

    $this->get(route('practice', [
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'difficulty' => 'medium',
        'year_from' => 2012,
        'year_to' => 2014,
    ]))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('StudentFrontend/PracticeSession')
            ->has('practiceQuestions', 1)
            ->where('practiceQuestions.0.question_number', 'Junior Paper A / Q-5(b)')
            ->where('practiceQuestions.0.question', 'Solve x² - 5x + 6 = 0')
            ->where('practiceQuestions.0.answers.1.answer_text', 'x = 2 or x = 3')
            ->missing('practiceQuestions.0.correct_option')
            ->missing('practiceQuestions.0.answers.1.is_correct')
            ->where('practiceQuestions.0.media.0.kind', 'pdf')
            ->where('practiceQuestions.0.media.0.url', Storage::disk('public')->url($media->file_path)));
});
