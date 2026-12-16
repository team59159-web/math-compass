<?php

use App\Models\Admin;
use App\Models\Category;
use App\Models\Competition;
use App\Models\Question;

test('an admin can add a competition', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);

    $response = $this->actingAs($admin, 'admin')
        ->postJson(route('admin.competitions.store'), [
            'name' => 'Junior Maths',
        ]);

    $response
        ->assertCreated()
        ->assertJsonPath('competition.name', 'Junior Maths');

    $this->assertDatabaseHas('competitions', [
        'name' => 'Junior Maths',
        'slug' => 'junior-maths',
        'is_active' => true,
    ]);
});

test('an admin can add a category', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);

    $response = $this->actingAs($admin, 'admin')
        ->postJson(route('admin.categories.store'), [
            'name' => 'Arithmetic',
        ]);

    $response
        ->assertCreated()
        ->assertJsonPath('category.name', 'Arithmetic');

    $this->assertDatabaseHas('categories', [
        'name' => 'Arithmetic',
        'slug' => 'arithmetic',
        'is_active' => true,
    ]);
});

test('dashboard provides overview data', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);
    Competition::create([
        'name' => 'Junior Maths',
        'slug' => 'junior-maths',
        'is_active' => true,
    ]);
    Category::create([
        'name' => 'Arithmetic',
        'slug' => 'arithmetic',
        'is_active' => true,
    ]);
    Question::create([
        'competition_id' => Competition::where('name', 'Junior Maths')
            ->firstOrFail()
            ->id,
        'category_id' => Category::where('name', 'Arithmetic')
            ->firstOrFail()
            ->id,
        'question_text' => 'What is 2 + 2?',
        'correct_answer' => '4',
        'status' => 'published',
    ]);
    $this->actingAs($admin, 'admin')
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Dashboard')
            ->where('competitionCount', 1)
            ->where('categoryCount', 1)
            ->where('studentCount', 0)
            ->where('questionCounts.published', 1)
            ->where('categoryCounts.0.name', 'Arithmetic')
            ->where('categoryCounts.0.count', 1)
            ->where('recentQuestions.0.question', 'What is 2 + 2?')
            ->where('recentQuestions.0.category', 'Arithmetic'));
});

test('question management page provides question controls data', function () {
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
    Question::create([
        'competition_id' => $competition->id,
        'category_id' => $category->id,
        'question_text' => 'What is 2 + 2?',
        'correct_answer' => '4',
        'status' => 'published',
    ]);
    Question::create([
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
            ->where('competitions.0.name', 'Junior Maths')
            ->where('categories.0.name', 'Arithmetic')
            ->where('questions.0.question', 'What is 2 + 2?')
            ->where('questions.1.question', 'What is 3 + 3?')
            ->where('questions.0.category', 'Arithmetic')
            ->where('questions.0.competition', 'Junior Maths')
            ->where('questionCounts.published', 1));
});

test('category management page provides categories', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);
    Category::create([
        'name' => 'Arithmetic',
        'slug' => 'arithmetic',
        'is_active' => true,
    ]);

    $this->actingAs($admin, 'admin')
        ->get(route('admin.categories.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Categories')
            ->where('categories.0.name', 'Arithmetic'));
});

test('competition management page provides competitions', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);
    Competition::create([
        'name' => 'Junior Maths',
        'slug' => 'junior-maths',
        'is_active' => true,
    ]);

    $this->actingAs($admin, 'admin')
        ->get(route('admin.competitions.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Competitions')
            ->where('competitions.0.name', 'Junior Maths'));
});

test('an admin can delete a category', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);
    $category = Category::create([
        'name' => 'Arithmetic',
        'slug' => 'arithmetic',
        'is_active' => true,
    ]);

    $this->actingAs($admin, 'admin')
        ->delete(route('admin.categories.destroy', $category))
        ->assertRedirect(route('admin.categories.index'));

    $this->assertDatabaseMissing('categories', [
        'id' => $category->id,
    ]);
});

test('an admin can delete a competition', function () {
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

    $this->actingAs($admin, 'admin')
        ->delete(route('admin.competitions.destroy', $competition))
        ->assertRedirect(route('admin.competitions.index'));

    $this->assertDatabaseMissing('competitions', [
        'id' => $competition->id,
    ]);
});

test('an admin can update a category', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);
    $category = Category::create([
        'name' => 'Arithmetic',
        'slug' => 'arithmetic',
        'is_active' => true,
    ]);

    $this->actingAs($admin, 'admin')
        ->put(route('admin.categories.update', $category), [
            'name' => 'Number Theory',
        ])
        ->assertRedirect(route('admin.categories.index'));

    $this->assertDatabaseHas('categories', [
        'id' => $category->id,
        'name' => 'Number Theory',
        'slug' => 'number-theory',
    ]);
});

test('an admin can update a competition', function () {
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

    $this->actingAs($admin, 'admin')
        ->put(route('admin.competitions.update', $competition), [
            'name' => 'Senior Maths',
        ])
        ->assertRedirect(route('admin.competitions.index'));

    $this->assertDatabaseHas('competitions', [
        'id' => $competition->id,
        'name' => 'Senior Maths',
        'slug' => 'senior-maths',
    ]);
});
