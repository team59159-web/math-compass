<?php

use App\Http\Controllers\AdminAuthController;
use Illuminate\Support\Facades\Route;

Route::get('/test', function () {
    return response()->json([
        'success' => true,
        'message' => 'Maths Compass API is working!',
    ]);
});

Route::post('/admin/login', [AdminAuthController::class, 'apiStore'])
    ->middleware('throttle:5,1')
    ->name('admin.api.login');
