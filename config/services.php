<?php

return [
    'gemini' => [
        'key' => env('GEMINI_API_KEY'),
        'text_model' => env('AI_TEXT_MODEL', 'gemini-3.5-flash-lite'),
        'image_model' => env('AI_IMAGE_MODEL', 'gemini-2.5-flash-image'),
    ],
];
