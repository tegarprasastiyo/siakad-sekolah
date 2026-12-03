export default function LetterSignature({
    city,
    date,
    title,
    signerName,
    nuptk,
}: {
    city: string;
    date: string;
    title: string;
    signerName: string;
    nuptk: string | null;
}) {
    return (
        <div
            className="letter-signature mt-6 ml-auto w-full max-w-[110mm] text-[12pt] leading-[1.3]"
            style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
        >
            <div className="grid grid-cols-[31mm_4mm_1fr] gap-x-1 text-left">
                <span>Dikeluarkan di</span>
                <span>:</span>
                <span>{city}</span>
                <span>Pada tanggal</span>
                <span>:</span>
                <span>{date}</span>
            </div>
            <p className="mt-1 text-left">{title}</p>
            <div className="h-[24mm]" aria-hidden="true" />
            <p className="text-left font-bold whitespace-nowrap underline underline-offset-2">
                {signerName}
            </p>
            {nuptk && <p className="text-left">NUPTK: {nuptk}</p>}
        </div>
    );
}
