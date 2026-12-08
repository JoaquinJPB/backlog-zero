<?php

namespace App\Http\Requests\Settings;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;

/**
 * `file`: a library CSV (LibraryCsv format). Its rows are checked by
 * ImportLibraryAction, which reports them one by one.
 */
class ImportLibraryRequest extends FormRequest
{
    public const MAX_KILOBYTES = 1024;

    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            // `extensions` checks the name the user gave it. `mimetypes` checks
            // the sniffed content type: libmagic reports most CSVs as
            // text/plain, so `mimes:csv` (the guessed extension) would reject
            // real ones. The action rejects anything not readable as UTF-8 CSV.
            'file' => [
                'required',
                'file',
                'extensions:csv',
                'mimetypes:text/csv,text/plain,application/csv',
                'max:'.self::MAX_KILOBYTES,
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'file.extensions' => __('validation.library_import.file_type'),
            'file.mimetypes' => __('validation.library_import.file_type'),
            'file.max' => __('validation.library_import.file_size', ['max' => self::MAX_KILOBYTES]),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return ['file' => __('validation.library_import.attribute')];
    }

    public function csvPath(): string
    {
        /** @var UploadedFile $file */
        $file = $this->file('file');

        return $file->getRealPath() ?: $file->getPathname();
    }
}
