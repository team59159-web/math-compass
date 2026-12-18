<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'competition_id',
    'category_id',
    'question_number',
    'question_text',
    'correct_answer',
    'solution',
    'year',
    'difficulty',
    'status',
])]
class Question extends Model
{
    protected function casts(): array
    {
        return [
            'year' => 'integer',
        ];
    }

    public function competition(): BelongsTo
    {
        return $this->belongsTo(Competition::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * @return HasMany<QuestionAnswer, $this>
     */
    public function answers(): HasMany
    {
        return $this->hasMany(QuestionAnswer::class);
    }

    /**
     * @return HasMany<QuestionMedia, $this>
     */
    public function media(): HasMany
    {
        return $this->hasMany(QuestionMedia::class);
    }
}
