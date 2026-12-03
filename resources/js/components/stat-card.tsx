import type { ComponentType } from 'react';
import { Card, CardContent } from '@/components/ui/card';

type Props = {
    icon: ComponentType<{ className?: string }>;
    label: string;
    value: string | number;
    hint?: string;
};

export default function StatCard({ icon: Icon, label, value, hint }: Props) {
    return (
        <Card>
            <CardContent className="flex items-center gap-4 pt-6">
                <div className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-5" />
                </div>
                <div>
                    <div className="text-2xl font-semibold">{value}</div>
                    <div className="text-sm text-muted-foreground">{label}</div>
                    {hint && (
                        <div className="text-xs text-muted-foreground">
                            {hint}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
