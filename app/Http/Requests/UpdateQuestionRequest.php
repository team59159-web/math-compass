<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateQuestionRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $options = $this->input('options');
        $optionValues = is_array($options) ? array_values($options) : [];

        return [
            'competition_id' => [
                'required',
                'integer',
                'exists:competitions,id,is_active,1',
            ],
            'category_id' => [
                'required',
                'integer',
                'exists:categories,id,is_active,1',
            ],
            'question' => ['required', 'string', 'max:5000'],
            'options' => ['required', 'array', 'size:4'],
            'options.*' => ['required', 'string', 'max:1000', 'distinct'],
            'options.A' => ['required'],
            'options.B' => ['required'],
            'options.C' => ['required'],
            'options.D' => ['required'],
            'correct_answer' => [
                'required',
                'string',
                'max:1000',
                Rule::in($optionValues),
            ],
            'solution' => ['nullable', 'string', 'max:10000'],
            'year' => ['required', 'integer', 'digits:4', 'min:1900', 'max:2100'],
            'difficulty' => [
                'required',
                Rule::in(['easy', 'medium', 'hard']),
            ],
            'status' => [
                'required',
                Rule::in(['draft', 'published', 'unpublished']),
            ],
            'images' => ['sometimes', 'array', 'max:10'],
            'images.*' => [
                'required',
                'file',
                'mimetypes:image/jpeg,image/png,image/svg+xml,image/webp',
                'max:5120',
            ],
            'pdfs' => ['sometimes', 'array', 'max:10'],
            'pdfs.*' => [
                'required',
                'file',
                'mimetypes:application/pdf',
                'max:10240',
            ],
        ];
    }
}
