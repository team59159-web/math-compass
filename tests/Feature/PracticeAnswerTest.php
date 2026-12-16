<?php

use App\Models\Category;
use App\Models\Competition;
use App\Models\Question;
use App\Models\QuestionAnswer;

test('selected answers are graded and counted once per question', function () {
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
    $questions = [];

    foreach ([1, 2] as $number) {
        $question = Question::create([
            'competition_id' => $competition->id,
            'category_id' => $category->id,
            'question_text' => "Question {$number}",
            'correct_answer' => 'B',
            'status' => 'published',
        ]);
        QuestionAnswer::create([
            'question_id' => $question->id,
            'label' => 'A',
            'answer_text' => 'Incorrect',
            'is_correct' => false,
        ]);
        QuestionAnswer::create([
            'question_id' => $question->id,
            'label' => 'B',
            'answer_text' => 'Correct',
            'is_correct' => true,
        ]);
        $questions[] = $question;
    }

    $this->get(route('practice'))->assertOk();

    $this->postJson(route('practice.answers.store'), [
        'question_id' => $questions[0]->id,
        'selected_option' => 'A',
    ])
        ->assertOk()
        ->assertJsonPath('is_correct', false)
        ->assertJsonPath('score', 0)
        ->assertJsonPath('answered_count', 1);

    $this->postJson(route('practice.answers.store'), [
        'question_id' => $questions[0]->id,
        'selected_option' => 'B',
    ])
        ->assertOk()
        ->assertJsonPath('is_correct', true)
        ->assertJsonPath('score', 1)
        ->assertJsonPath('answered_count', 1);

    $this->postJson(route('practice.answers.store'), [
        'question_id' => $questions[0]->id,
        'selected_option' => 'B',
    ])
        ->assertOk()
        ->assertJsonPath('score', 1)
        ->assertJsonPath('answered_count', 1);

    $this->postJson(route('practice.answers.store'), [
        'question_id' => $questions[1]->id,
        'selected_option' => 'A',
    ])
        ->assertOk()
        ->assertJsonPath('score', 1)
        ->assertJsonPath('answered_count', 2);
});

test('selected option must belong to the submitted question', function () {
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
        'correct_answer' => 'A',
        'status' => 'published',
    ]);
    QuestionAnswer::create([
        'question_id' => $question->id,
        'label' => 'A',
        'answer_text' => '4',
        'is_correct' => true,
    ]);

    $this->get(route('practice'))->assertOk();

    $this->postJson(route('practice.answers.store'), [
        'question_id' => $question->id,
        'selected_option' => 'B',
    ])->assertInvalid([
        'selected_option' => 'The selected answer option is invalid.',
    ]);
});

test('only questions in the active filtered practice session can be submitted', function () {
    $competition = Competition::create([
        'name' => 'Junior Maths',
        'slug' => 'junior-maths',
        'is_active' => true,
    ]);
    $otherCompetition = Competition::create([
        'name' => 'Senior Maths',
        'slug' => 'senior-maths',
        'is_active' => true,
    ]);
    $category = Category::create([
        'name' => 'Arithmetic',
        'slug' => 'arithmetic',
        'is_active' => true,
    ]);
    $practiceQuestion = Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'Question in this practice session',
        'correct_answer' => 'A',
        'status' => 'published',
    ]);
    $otherQuestion = Question::create([
        'competition_id' => $otherCompetition->id,
        'category_id' => $category->id,
        'question_text' => 'Question outside this practice session',
        'correct_answer' => 'A',
        'status' => 'published',
    ]);

    foreach ([$practiceQuestion, $otherQuestion] as $question) {
        QuestionAnswer::create([
            'question_id' => $question->id,
            'label' => 'A',
            'answer_text' => 'Answer',
            'is_correct' => true,
        ]);
    }

    $this->get(route('practice', [
        'competition_id' => $competition->id,
        'category_id' => $category->id,
    ]))->assertOk();

    $this->postJson(route('practice.answers.store'), [
        'question_id' => $otherQuestion->id,
        'selected_option' => 'A',
    ])
        ->assertStatus(422)
        ->assertJsonPath(
            'message',
            'This question is not part of the active practice session.',
        );
});

test('practice results reset when a fresh practice page is loaded', function () {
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
        'correct_answer' => 'A',
        'status' => 'published',
    ]);
    $previousQuestion = Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'What is 3 + 3?',
        'correct_answer' => 'A',
        'status' => 'published',
    ]);
    QuestionAnswer::create([
        'question_id' => $question->id,
        'label' => 'A',
        'answer_text' => '4',
        'is_correct' => true,
    ]);
    QuestionAnswer::create([
        'question_id' => $previousQuestion->id,
        'label' => 'A',
        'answer_text' => '6',
        'is_correct' => true,
    ]);

    $this->get(route('practice'))->assertOk();

    $this->postJson(route('practice.answers.store'), [
        'question_id' => $previousQuestion->id,
        'selected_option' => 'A',
    ])->assertJsonPath('answered_count', 1);

    $this->get(route('practice'))->assertOk();

    $this->postJson(route('practice.answers.store'), [
        'question_id' => $question->id,
        'selected_option' => 'A',
    ])
        ->assertOk()
        ->assertJsonPath('score', 1)
        ->assertJsonPath('answered_count', 1);
});
