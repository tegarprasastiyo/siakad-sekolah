export type LabItemRow = {
    id: number;
    room_id: number;
    name: string;
    specification: string | null;
    unit: string;
    required_quantity: number;
    notes: string | null;
    lab: { code: string; name: string } | null;
    units_count: number;
    good_count: number;
    damaged_count: number;
    lost_count: number;
    shortage: number;
};
