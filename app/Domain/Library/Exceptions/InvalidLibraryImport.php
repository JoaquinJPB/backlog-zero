<?php

namespace App\Domain\Library\Exceptions;

use RuntimeException;

/**
 * The whole import file was rejected before any row was imported. The
 * message is user-facing (Spanish, from lang/es).
 */
final class InvalidLibraryImport extends RuntimeException
{
    public static function unreadable(): self
    {
        return new self(__('validation.library_import.unreadable'));
    }

    /**
     * @param  list<string>  $columns
     */
    public static function badHeader(array $columns): self
    {
        return new self(__('validation.library_import.bad_header', ['columns' => implode(',', $columns)]));
    }

    public static function empty(): self
    {
        return new self(__('validation.library_import.empty'));
    }

    public static function tooManyRows(int $max): self
    {
        return new self(__('validation.library_import.too_many_rows', ['max' => $max]));
    }
}
