import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { store } from '@/actions/App/Http/Controllers/Onboarding/UsernameController';
import AppLayout from '@/components/app-layout';
import UsernameField from '@/components/username-field';
import { useTranslation } from '@/lib/i18n';
import { buttonClass, pageTitleClass, panelClass } from '@/lib/ui';

interface UsernameRules {
    min: number;
    max: number;
}

interface ChooseUsernameProps {
    suggestion: string;
    rules: UsernameRules;
}

export default function ChooseUsername({
    suggestion,
    rules,
}: ChooseUsernameProps) {
    const { t } = useTranslation();
    const form = useForm({ username: suggestion });

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        form.submit(store());
    }

    return (
        <AppLayout
            width="narrow"
            band={
                <>
                    <h1 className={pageTitleClass}>{t('onboarding.title')}</h1>
                    <p className="mt-3 max-w-[65ch] text-lg text-ink-muted">
                        {t('onboarding.intro', { url: '' })}
                    </p>
                </>
            }
        >
            <Head title={t('onboarding.title')} />

            <form onSubmit={submit} className={panelClass}>
                {/* Your profile's address, as you type. */}
                <p className="type-headline text-3xl wrap-anywhere text-accent md:text-5xl">
                    /u/{form.data.username || '…'}
                </p>
                <div className="mt-6 space-y-6 pt-6 rule-t">
                    <UsernameField
                        value={form.data.username}
                        onChange={(value) => form.setData('username', value)}
                        error={form.errors.username}
                        rules={rules}
                    />
                    <button
                        type="submit"
                        disabled={form.processing}
                        className={buttonClass('primary')}
                    >
                        {t('onboarding.submit')}
                    </button>
                </div>
            </form>
        </AppLayout>
    );
}
