<?php

use App\Http\Controllers\AdminAuthController;
use App\Http\Controllers\AdminDashboardController;
use App\Http\Controllers\AdminSettingsController;
use App\Http\Controllers\AiProviderModelsController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\CompetitionController;
use App\Http\Controllers\PracticeAiAnalysisController;
use App\Http\Controllers\PracticeAnswerController;
use App\Http\Controllers\QuestionController;
use App\Http\Controllers\QuestionMediaController;
use App\Http\Controllers\StudentPracticeController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'StudentFrontend/Home')->name('home');
Route::get('/competitions', [StudentPracticeController::class, 'competitions'])
    ->name('competitions');
Route::get('/practice', [StudentPracticeController::class, 'index'])
    ->name('practice');
Route::post('/practice/answers', [PracticeAnswerController::class, 'store'])
    ->middleware('throttle:60,1')
    ->name('practice.answers.store');
Route::post(
    '/practice/ai-analysis',
    [PracticeAiAnalysisController::class, 'store'],
)
    ->middleware('throttle:10,1')
    ->name('practice.ai-analysis');

Route::inertia('/mc-secure-access', 'Login')->name('login');

Route::post('/admin/login', [AdminAuthController::class, 'store'])
    ->middleware('throttle:5,1')
    ->name('admin.login');

Route::post('/admin/logout', [AdminAuthController::class, 'destroy'])
    ->middleware('auth:admin')
    ->name('admin.logout');

Route::get('/admin/dashboard', [AdminDashboardController::class, 'index'])
    ->middleware('auth:admin')
    ->name('admin.dashboard');

Route::get('/admin/settings', [AdminSettingsController::class, 'index'])
    ->middleware('auth:admin')
    ->name('admin.settings.index');

Route::put('/admin/settings', [AdminSettingsController::class, 'update'])
    ->middleware('auth:admin')
    ->name('admin.settings.update');

Route::post('/admin/settings/models', [AiProviderModelsController::class, 'store'])
    ->middleware(['auth:admin', 'throttle:20,1'])
    ->name('admin.settings.models');

Route::get('/admin/competitions', [CompetitionController::class, 'index'])
    ->middleware('auth:admin')
    ->name('admin.competitions.index');

Route::post('/admin/competitions', [CompetitionController::class, 'store'])
    ->middleware('auth:admin')
    ->name('admin.competitions.store');
Route::delete('/admin/competitions/{competition}', [CompetitionController::class, 'destroy'])
    ->middleware('auth:admin')
    ->name('admin.competitions.destroy');

Route::put('/admin/competitions/{competition}', [CompetitionController::class, 'update'])
    ->middleware('auth:admin')
    ->name('admin.competitions.update');

Route::get('/admin/categories', [CategoryController::class, 'index'])
    ->middleware('auth:admin')
    ->name('admin.categories.index');
Route::post('/admin/categories', [CategoryController::class, 'store'])
    ->middleware('auth:admin')
    ->name('admin.categories.store');

Route::delete('/admin/categories/{category}', [CategoryController::class, 'destroy'])
    ->middleware('auth:admin')
    ->name('admin.categories.destroy');

Route::put('/admin/categories/{category}', [CategoryController::class, 'update'])
    ->middleware('auth:admin')
    ->name('admin.categories.update');

Route::post('/admin/questions', [QuestionController::class, 'store'])
    ->middleware('auth:admin')
    ->name('admin.questions.store');
Route::get('/admin/questions', [QuestionController::class, 'index'])
    ->middleware('auth:admin')
    ->name('admin.questions.index');

Route::put('/admin/questions/{question}', [QuestionController::class, 'update'])
    ->middleware('auth:admin')
    ->name('admin.questions.update');

Route::delete('/admin/questions/{question}', [QuestionController::class, 'destroy'])
    ->middleware('auth:admin')
    ->name('admin.questions.destroy');

Route::delete('/admin/questions/{question}/media/{media}', [QuestionMediaController::class, 'destroy'])
    ->middleware('auth:admin')
    ->scopeBindings()
    ->name('admin.questions.media.destroy');
