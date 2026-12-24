import { useId } from 'react';
import { useTranslation } from '@/lib/i18n';
import { errorClass, hintClass, labelClass } from '@/lib/ui';
import { cn } from '@/lib/utils';

interface UsernameFieldProps {
    value: string;
    onChange: (value: string) => void;
    error?: string;
    rules: { min: number; max: number };
}

export default function UsernameField({
    value,
    onChange,
    error,
    rules,
}: UsernameFieldProps) {
    const { t } = useTranslation();
    const id = useId();
    const hintId = `${id}-hint`;
    const errorId = `${id}-error`;
    const invalid = error !== undefined;

    return (
        <div>
            <label htmlFor={id} className={labelClass}>
                {t('onboarding.label')}
            </label>
            <div
                className={cn(
                    'mt-2 flex h-[46px] rounded-md border-2 transition-colors duration-150 focus-within:border-accent focus-within:ring-1 focus-within:ring-accent hover:border-ink-muted',
                    invalid ? 'border-alert' : 'border-line',
                )}
            >
                <span className="flex items-center pl-3 font-extrabold text-accent select-none">
                    @
                </span>
                <input
                    id={id}
                    name="username"
                    value={value}
                    onChange={(event) =>
                        onChange(event.target.value.toLowerCase())
                    }
                    minLength={rules.min}
                    maxLength={rules.max}
                    pattern="[a-z0-9_]+"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    aria-invalid={invalid}
                    aria-describedby={invalid ? errorId : hintId}
                    className="w-full bg-transparent px-1.5 text-ink outline-none"
                />
            </div>
            {invalid ? (
                <p id={errorId} className={errorClass}>
                    {error}
                </p>
            ) : (
                <p id={hintId} className={hintClass}>
                    {t('onboarding.hint', rules)}
                </p>
            )}
        </div>
    );
}
