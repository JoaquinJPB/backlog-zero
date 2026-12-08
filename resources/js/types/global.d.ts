import type { Auth } from '@/types/auth';
import type { Translations } from '@/types/i18n';
import type { LibraryImportResult } from '@/types/library';

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            locale: string;
            auth: Auth;
            translations: Translations;
            authProviders: string[];
            [key: string]: unknown;
        };
        flashDataType: {
            error?: string;
            success?: string;
            /** Only after POST settings/library/import ran. */
            libraryImport?: LibraryImportResult;
        };
    }
}
