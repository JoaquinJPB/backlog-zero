import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { store } from '@/actions/App/Http/Controllers/Onboarding/UsernameController';
import AppLayout from '@/components/app-layout';
import UsernameField from '@/components/username-field';
import { useTranslation } from '@/lib/i18n';
import { buttonClass, pageTitleClass } from '@/lib/ui';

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
        <AppLayout width="narrow">
            <Head title={t('onboarding.title')} />
            <h1 className={pageTitleClass}>{t('onboarding.title')}</h1>
            <p className="mt-5 text-lg text-ink-muted">
                {t('onboarding.intro', { url: '' })}
                <span className="font-bold text-accent">
                    /u/{form.data.username || '…'}
                </span>
            </p>

            <form onSubmit={submit} className="mt-9 space-y-6 pt-9 rule-t">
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
            </form>
        </AppLayout>
    );
}
