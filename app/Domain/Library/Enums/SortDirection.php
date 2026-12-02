<?php

namespace App\Domain\Library\Enums;

/**
 * Which way a LibrarySort runs; each criterion has a natural default
 * (LibrarySort::defaultDirection()).
 */
enum SortDirection: string
{
    case Asc = 'asc';
    case Desc = 'desc';
}
