import { Badge } from '@/components/ui/badge';

export type Condition = 'baik' | 'rusak_ringan' | 'rusak_berat' | 'hilang';

const label: Record<Condition, string> = {
    baik: 'Baik',
    rusak_ringan: 'Rusak ringan',
    rusak_berat: 'Rusak berat',
    hilang: 'Hilang',
};

const variant: Record<Condition, 'secondary' | 'outline' | 'destructive'> = {
    baik: 'secondary',
    rusak_ringan: 'outline',
    rusak_berat: 'destructive',
    hilang: 'destructive',
};

export function ConditionBadge({ condition }: { condition: Condition }) {
    return <Badge variant={variant[condition]}>{label[condition]}</Badge>;
}
