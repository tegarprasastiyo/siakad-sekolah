/** Surat BK yang ditandatangani siswa (di atas materai) dan orang tua/wali. */
export const PARTY_TEMPLATES: Record<string, string> = {
    bk_perjanjian: 'Yang membuat perjanjian,',
    bk_pernyataan: 'Yang membuat pernyataan,',
};

export default function PartySignatures({
    templateKey,
    studentName,
    guardianName,
}: {
    templateKey: string;
    studentName: string | null;
    guardianName: string | null;
}) {
    const caption = PARTY_TEMPLATES[templateKey];

    if (!caption) {
        return null;
    }

    const blank = '........................................';

    return (
        <div
            className="mt-6 grid grid-cols-2 gap-8 text-center text-[12pt] leading-[1.3]"
            style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
        >
            <div>
                <p>Orang Tua / Wali,</p>
                <div className="h-[24mm]" aria-hidden="true" />
                <p className="font-bold underline underline-offset-2">
                    {guardianName || blank}
                </p>
            </div>
            <div>
                <p>{caption}</p>
                <div className="flex h-[24mm] items-center justify-center">
                    <span
                        className="border border-dashed px-2 py-1 text-[8pt]"
                        style={{ borderColor: '#000' }}
                    >
                        Materai 10.000
                    </span>
                </div>
                <p className="font-bold underline underline-offset-2">
                    {studentName || blank}
                </p>
            </div>
        </div>
    );
}
