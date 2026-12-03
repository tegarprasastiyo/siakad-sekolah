type Props = {
    logo: string | null;
    name: string;
    address: string;
    legal: string;
    image?: string | null;
};

export default function Letterhead({
    logo,
    name,
    address,
    legal,
    image,
}: Props) {
    if (image) {
        return (
            <div
                className="letterhead-image"
                style={{ width: '100%', backgroundColor: '#fff' }}
            >
                <img
                    src={image}
                    alt="Kop surat sekolah"
                    style={{
                        display: 'block',
                        width: '100%',
                        height: 'auto',
                        maxHeight: '44mm',
                        objectFit: 'contain',
                        objectPosition: 'left center',
                        backgroundColor: '#fff',
                    }}
                />
            </div>
        );
    }

    return (
        <>
            <header
                className="grid w-full grid-cols-[30mm_minmax(0,1fr)] items-center gap-1"
                style={{
                    fontFamily: 'Arial, Helvetica, sans-serif',
                    color: '#000',
                    backgroundColor: '#fff',
                }}
            >
                {logo ? (
                    <img
                        src={logo}
                        alt="Logo sekolah"
                        className="h-[30mm] w-[30mm] justify-self-center object-contain"
                    />
                ) : (
                    <div className="grid h-[30mm] w-[30mm] place-items-center justify-self-center rounded-full border-2 border-emerald-900 text-center text-[8pt] font-bold text-emerald-900">
                        LOGO
                        <br />
                        SEKOLAH
                    </div>
                )}
                <div className="min-w-0 text-center">
                    <h1 className="text-[22pt] leading-[1.05] font-bold uppercase">
                        {name}
                    </h1>
                    <p className="mt-0.5 text-[12pt] leading-[1.15]">
                        {address}
                    </p>
                    <p className="text-[11pt] leading-[1.15] whitespace-pre-line">
                        {legal}
                    </p>
                </div>
            </header>
            <div className="letterhead-rules mt-2.5" aria-hidden="true">
                <div />
                <div />
            </div>
        </>
    );
}
