import { usePage } from '@inertiajs/react';

type PageProps = {
    auth?: {
        user?: {
            permissions?: string[];
            roles?: string[];
            role_labels?: string[];
        } | null;
    };
};

export function useCan() {
    const { auth } = usePage<PageProps>().props;
    const permissions = auth?.user?.permissions ?? [];

    return (permission: string) => permissions.includes(permission);
}

export function useRoles() {
    const { auth } = usePage<PageProps>().props;

    return {
        roles: auth?.user?.roles ?? [],
        roleLabels: auth?.user?.role_labels ?? [],
        hasRole: (role: string) => (auth?.user?.roles ?? []).includes(role),
    };
}
