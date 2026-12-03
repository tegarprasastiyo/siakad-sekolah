import { useEffect, useRef } from 'react';
import { usePage } from '@inertiajs/react';
import { toast } from 'sonner';

type PageProps = {
    flash?: {
        success?: string | null;
        error?: string | null;
    };
};

export function FlashToasts() {
    const { flash } = usePage<PageProps>().props;
    const lastRef = useRef<{ success?: string | null; error?: string | null }>(
        {},
    );

    useEffect(() => {
        if (flash?.success && flash.success !== lastRef.current.success) {
            toast.success(flash.success);
        }

        if (flash?.error && flash.error !== lastRef.current.error) {
            toast.error(flash.error);
        }

        lastRef.current = flash ?? {};
    }, [flash]);

    return null;
}
