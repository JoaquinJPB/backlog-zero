import { Head, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { update } from '@/actions/App/Http/Controllers/Settings/ProfileController';
import AppLayout from '@/components/app-layout';
import FavoriteGamesEditor from '@/components/favorite-games-editor';
import FlashMessages from '@/components/flash-messages';
import LibraryCsvPanel from '@/components/library-csv-panel';
import Notice from '@/components/notice';
import UsernameField from '@/components/username-field';
import { useTranslation } from '@/lib/i18n';
import {
    buttonClass,
    errorClass,
    fieldClass,
    hintClass,
    labelClass,
    pageTitleClass,
    panelClass,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { GameSummary } from '@/types/games';

interface Profile {
    name: string;
    username: string;
    email: string;
}

// Mirrors Settings\ProfileController::edit().
interface ProfileRules {
    name_max: number;
    username: { min: number; max: number };
    favorites_max: number;
    search_min: number;
    search_max: number;
    import_max_kb: number;
    import_max_rows: number;
    import_columns: string[];
}

interface ProfileSettingsProps {
    profile: Profile;
    favorites: GameSummary[];
    rules: ProfileRules;
}

export default function ProfileSettings({
    profile,
    favorites,
    rules,
}: ProfileSettingsProps) {
    const { t } = useTranslation();
    const { flash } = usePage();
    const form = useForm({ name: profile.name, username: profile.username });
    const usernameChanged = form.data.username !== profile.username;

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        form.submit(update(), {
            preserveScroll: true,
            onSuccess: () => form.setDefaults(),
        });
    }

    return (
        // After an import its result panel stands in for the success flash.
        <AppLayout
            width="narrow"
            inlineFlash
            band={<h1 className={pageTitleClass}>{t('settings.title')}</h1>}
        >
            {flash.libraryImport === undefined && <FlashMessages />}
            <Head title={t('settings.title')} />
            <form onSubmit={submit} className={cn(panelClass, 'space-y-6')}>
                <div>
                    <label htmlFor="name" className={labelClass}>
                        {t('settings.name_label')}
                    </label>
                    <input
                        id="name"
                        name="name"
                        value={form.data.name}
                        onChange={(event) =>
                            form.setData('name', event.target.value)
                        }
                        maxLength={rules.name_max}
                        autoComplete="name"
                        required
                        aria-invalid={form.errors.name !== undefined}
                        className={fieldClass}
                    />
                    <p
                        className={
                            form.errors.name !== undefined
                                ? errorClass
                                : hintClass
                        }
                    >
                        {form.errors.name ??
                            t('settings.name_hint', { max: rules.name_max })}
                    </p>
                </div>

                <div>
                    <UsernameField
                        value={form.data.username}
                        onChange={(value) => form.setData('username', value)}
                        error={form.errors.username}
                        rules={rules.username}
                    />
                    {usernameChanged && (
                        <Notice className="mt-3">
                            {t('settings.username_warning')}
                        </Notice>
                    )}
                </div>

                <div>
                    <label htmlFor="email" className={labelClass}>
                        {t('settings.email_label')}
                    </label>
                    <input
                        id="email"
                        value={profile.email}
                        readOnly
                        className={cn(
                            fieldClass,
                            'cursor-default bg-ground text-ink-muted',
                        )}
                    />
                    <p className={hintClass}>{t('settings.email_hint')}</p>
                </div>

                <button
                    type="submit"
                    disabled={form.processing || !form.isDirty}
                    className={buttonClass('primary')}
                >
                    {t('settings.submit')}
                </button>
            </form>

            <FavoriteGamesEditor
                favorites={favorites}
                max={rules.favorites_max}
                searchMin={rules.search_min}
                searchMax={rules.search_max}
            />

            <LibraryCsvPanel
                maxKb={rules.import_max_kb}
                maxRows={rules.import_max_rows}
                columns={rules.import_columns}
            />
        </AppLayout>
    );
}
