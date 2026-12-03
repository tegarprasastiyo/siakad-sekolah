import { Badge } from '@/components/ui/badge';

export type Condition = 'baik' | 'rusak_ringan' | 'rusak_berat';

const label: Record<Condition, string> = {
    baik: 'Baik',
    rusak_ringan: 'Rusak ringan',
    rusak_berat: 'Rusak berat',
};

const variant: Record<Condition, 'secondary' | 'outline' | 'destructive'> = {
    baik: 'secondary',
    rusak_ringan: 'outline',
    rusak_berat: 'destructive',
};

export function ConditionBadge({ condition }: { condition: Condition }) {
    return <Badge variant={variant[condition]}>{label[condition]}</Badge>;
}
