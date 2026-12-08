<?php

namespace App\Providers;

use App\Domain\Users\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureRouteBindings();
        $this->configureRateLimiters();
    }

    /**
     * HTTP limiters whose answer is a page flash, not a bare 429 page (which
     * Inertia shows as a raw error). Here rather than in a module provider:
     * the redirect and the flash are HTTP concerns, and Library has none.
     */
    protected function configureRateLimiters(): void
    {
        $limits = [
            'library-import' => ['per_minute' => 10, 'message' => 'ui.library_import.too_many_imports'],
            'library-export' => ['per_minute' => 10, 'message' => 'ui.library_import.too_many_exports'],
        ];

        foreach ($limits as $name => $limit) {
            RateLimiter::for($name, fn (Request $request): Limit => Limit::perMinute($limit['per_minute'])
                ->by((string) ($request->user()?->getAuthIdentifier() ?? $request->ip()))
                ->response(function () use ($limit): RedirectResponse {
                    Inertia::flash('error', __($limit['message']));

                    return redirect()->route('settings.profile');
                }));
        }
    }

    /**
     * {user} in a URL is always a username. Explicit rather than implicit
     * binding because the profile sections are also served on routes whose
     * controller doesn't take the model (/journal, /library), and implicit
     * binding only substitutes what the signature asks for.
     */
    protected function configureRouteBindings(): void
    {
        Route::bind('user', fn (string $value): User => User::query()
            ->where('username', $value)
            ->firstOrFail());
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
