<?php
declare(strict_types=1);

namespace App;

/** Erreur HTTP renvoyée au client sous forme JSON. */
final class HttpError extends \RuntimeException
{
    public function __construct(public readonly int $status, string $message, public readonly array $details = [])
    {
        parent::__construct($message);
    }
}
