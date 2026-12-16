<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LoadAiProviderModelsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'provider' => [
                'required',
                'string',
                Rule::in(array_keys(config('ai.providers'))),
            ],
            'api_key' => ['nullable', 'string', 'max:4096'],
        ];
    }
}
