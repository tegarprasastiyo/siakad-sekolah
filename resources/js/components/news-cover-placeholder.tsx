import { SchoolMark } from '@/components/school-mark';

type Props = {
    dense?: boolean;
};

export default function NewsCoverPlaceholder({ dense = false }: Props) {
    return (
        <div
            aria-hidden="true"
            className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#10291f] via-[#1d4a34] to-[#10241b] text-[#f5eddd]"
        >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_22%,rgba(220,168,109,0.2),transparent_35%)]" />
            <div className="pointer-events-none absolute -right-10 -bottom-24 size-48 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -right-2 -bottom-16 size-32 rounded-full border border-white/10" />

            <div
                className={`relative flex flex-col items-center text-center ${dense ? 'gap-1' : 'gap-2'}`}
            >
                <SchoolMark
                    className={
                        dense
                            ? 'size-5 text-[#e1b477]'
                            : 'size-9 text-[#e1b477]'
                    }
                />
                <span
                    className={`font-serif font-medium ${dense ? 'text-[10px]' : 'text-xl sm:text-2xl'}`}
                >
                    Kabar Sekolah
                </span>
                <span
                    className={`font-semibold tracking-[0.18em] text-white/65 uppercase ${dense ? 'text-[7px]' : 'text-[9px]'}`}
                >
                    SMKS As Syifa · Kisaran
                </span>
            </div>
        </div>
    );
}
