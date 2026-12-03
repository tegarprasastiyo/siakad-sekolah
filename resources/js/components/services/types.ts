export type ServiceStatus = 'diajukan' | 'diproses' | 'selesai' | 'ditolak';

export type ServiceRow = {
    id: number;
    type: string;
    type_label: string;
    purpose: string;
    details: string | null;
    status: ServiceStatus;
    status_label: string;
    response_note: string | null;
    student: { id: number; name: string; nis: string } | null;
    class_name: string | null;
    requester: string | null;
    handler: string | null;
    created_at: string | null;
    letter: { id: number; number: string | null; status: string } | null;
    compose_url: string | null;
    download_url: string | null;
};

export const serviceStatusVariant: Record<
    ServiceStatus,
    'default' | 'secondary' | 'destructive' | 'outline'
> = {
    diajukan: 'outline',
    diproses: 'secondary',
    selesai: 'default',
    ditolak: 'destructive',
};
