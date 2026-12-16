<?php

use App\Models\Admin;

test('an admin can log in through the secure web flow', function () {
    Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);

    $response = $this->postJson(route('admin.login'), [
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);

    $response
        ->assertOk()
        ->assertJsonPath('message', 'Signed in successfully.');

    $this->assertAuthenticatedAs(
        Admin::where('email', 'admin@gmail.com')->firstOrFail(),
        'admin',
    );
});

test('an unauthenticated admin cannot open the dashboard', function () {
    $this->get(route('admin.dashboard'))
        ->assertRedirect(route('login'));
});

test('an authenticated admin can open the dashboard', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);

    $this->actingAs($admin, 'admin')
        ->get(route('admin.dashboard'))
        ->assertOk();
});

test('an authenticated admin can log out', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);

    $response = $this->actingAs($admin, 'admin')
        ->post(route('admin.logout'));

    $response->assertRedirect(route('login'));
    $this->assertGuest('admin');

    $this->get(route('admin.dashboard'))
        ->assertRedirect(route('login'));
});

test('an admin can log in through the API with valid credentials', function () {
    $admin = Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);

    $response = $this->postJson(route('admin.api.login'), [
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);

    $response
        ->assertOk()
        ->assertJsonPath('admin.id', $admin->id)
        ->assertJsonPath('admin.email', 'admin@gmail.com')
        ->assertJsonStructure([
            'admin' => ['id', 'name', 'email'],
            'token',
        ]);

    $this->assertDatabaseHas('personal_access_tokens', [
        'tokenable_type' => Admin::class,
        'tokenable_id' => $admin->id,
        'name' => 'admin-dashboard',
    ]);
});

test('an admin cannot log in through the API with invalid credentials', function () {
    Admin::create([
        'name' => 'Admin',
        'email' => 'admin@gmail.com',
        'password' => '#321',
    ]);

    $response = $this->postJson(route('admin.api.login'), [
        'email' => 'admin@gmail.com',
        'password' => 'wrong-password',
    ]);

    $response
        ->assertUnprocessable()
        ->assertJsonValidationErrors('email');

    $this->assertDatabaseCount('personal_access_tokens', 0);
});
