import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Check, Download, FileText } from 'lucide-react';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import ActiveCertificateBody from '@/components/letters/active-certificate-body';
import LetterSignature from '@/components/letters/letter-signature';
import PartySignatures, {
    PARTY_TEMPLATES,
} from '@/components/letters/party-signatures';
import Letterhead from '@/components/letters/letterhead';
import QrCode from '@/components/pmb/qr-code';

type PrintLetter = {
    id: number;
    number: string;
    date: string;
    status: string;
    school_name: string;
    template_name?: string;
    template_key?: string;
    paper_size?: 'legal' | 'a4';
    rendered_body?: string | null;
    rendered_subject?: string | null;
    school_npsn: string | null;
    school_address: string | null;
    school_city: string | null;
    school_logo_url: string | null;
    letterhead_name: string | null;
    letterhead_address: string | null;
    letterhead_legal: string | null;
    student: {
        name: string;
        nis: string;
        nisn: string | null;
        gender: string;
        birth_place: string | null;
        birth_date: string | null;
        class_name: string | null;
        major_name: string | null;
        address: string | null;
    } | null;
    guardian: {
        name: string;
        relation: string | null;
        address: string | null;
    } | null;
    academic_year: string;
    purpose: string;
    signer_name: string;
    signer_title: string;
    signer_nuptk: string | null;
    sifat?: string | null;
    lampiran?: string | null;
    signature_url?: string | null;
    stamp_url?: string | null;
};
type Props = {
    /** Diisi saat pemohon layanan membuka suratnya: tombol terbit disembunyikan. */
    backUrl?: string | null;
    verify_url?: string | null;
    letter: PrintLetter;
    school: {
        name: string;
        npsn: string | null;
        address: string | null;
        city: string | null;
        logo_url: string | null;
        letterhead_image_url?: string | null;
        letterhead_name: string | null;
        letterhead_address: string | null;
        letterhead_legal: string | null;
    };
};

function dateLabel(value: string | null): string {
    if (!value) return '—';
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    }).format(new Date(`${value.slice(0, 10)}T00:00:00`));
}

function escapeHtml(value: string): string {
    return value.replace(
        /[&<>"']/g,
        (character) =>
            ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            })[character] ?? character,
    );
}

function copyWordStyles(source: HTMLElement, target: HTMLElement): void {
    const properties = [
        'font-family',
        'font-size',
        'font-weight',
        'font-style',
        'color',
        'text-align',
        'line-height',
        'text-decoration',
        'white-space',
        'margin',
        'margin-top',
        'margin-bottom',
        'margin-left',
        'margin-right',
        'padding',
        'padding-top',
        'padding-bottom',
        'padding-left',
        'padding-right',
        'width',
        'height',
        'max-width',
        'vertical-align',
        'border-collapse',
    ];
    const computed = window.getComputedStyle(source);
    properties.forEach((property) => {
        const value = computed.getPropertyValue(property);
        if (value) target.style.setProperty(property, value);
    });
    Array.from(source.children).forEach((child, index) => {
        const targetChild = target.children[index];
        if (child instanceof HTMLElement && targetChild instanceof HTMLElement)
            copyWordStyles(child, targetChild);
    });
}

async function imageAsDataUrl(image: HTMLImageElement): Promise<string> {
    if (image.src.startsWith('data:')) return image.src;
    const response = await fetch(image.src, { credentials: 'same-origin' });
    if (!response.ok)
        throw new Error('Logo sekolah tidak dapat dimuat untuk ekspor.');
    const blob = await response.blob();
    return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                resolve(reader.result);
            } else {
                reject(new Error('Logo sekolah gagal disiapkan.'));
            }
        };
        reader.onerror = () =>
            reject(new Error('Logo sekolah gagal disiapkan.'));
        reader.readAsDataURL(blob);
    });
}

async function downloadWordDocument(
    article: HTMLElement,
    filename: string,
    paperSize: 'legal' | 'a4',
): Promise<void> {
    const clone = article.cloneNode(true) as HTMLElement;
    copyWordStyles(article, clone);
    const sourceHeader = article.querySelector('header');
    const wordHeader = clone.querySelector('header');
    const sourcePhoto = article.querySelector('.letterhead-image img');
    const wordPhotoContainer = clone.querySelector('.letterhead-image');
    if (sourcePhoto instanceof HTMLImageElement && wordPhotoContainer) {
        const table = document.createElement('table');
        table.setAttribute('width', '100%');
        table.style.cssText =
            'width:100%;border-collapse:collapse;background:#fff;margin:0 0 10pt';
        const cell = document.createElement('td');
        cell.style.cssText = 'padding:0;background:#fff';
        const image = document.createElement('img');
        image.src = await imageAsDataUrl(sourcePhoto);
        image.alt = 'Kop surat sekolah';
        image.style.cssText =
            'display:block;width:100%;height:auto;max-height:44mm;object-fit:contain;object-position:left center';
        cell.appendChild(image);
        const row = document.createElement('tr');
        row.appendChild(cell);
        const body = document.createElement('tbody');
        body.appendChild(row);
        table.appendChild(body);
        wordPhotoContainer.replaceWith(table);
    }
    if (!sourcePhoto && sourceHeader && wordHeader) {
        const title = sourceHeader.querySelector('h1')?.textContent ?? '';
        const paragraphs = Array.from(sourceHeader.querySelectorAll('p'));
        const address = paragraphs[0]?.textContent ?? '';
        const legal = paragraphs[1]?.textContent ?? '';
        const sourceLogo = sourceHeader.querySelector('img');
        const logo = sourceLogo
            ? `<img src="${await imageAsDataUrl(sourceLogo)}" style="width:30mm;height:30mm;object-fit:contain">`
            : '';
        const headerTable = document.createElement('table');
        headerTable.setAttribute('width', '100%');
        headerTable.style.cssText =
            'width:100%;border-collapse:collapse;border-bottom:3pt double #000;margin-bottom:10pt;font-family:Arial,Helvetica,sans-serif';
        headerTable.innerHTML = `<tbody><tr><td width="32mm" valign="middle" style="width:32mm;padding:0 2mm 3mm 0">${logo}</td><td valign="middle" align="center" style="padding:0 0 3mm;text-align:center"><div style="font-size:22pt;font-weight:bold;line-height:1.05;text-transform:uppercase">${escapeHtml(title)}</div><div style="font-size:12pt;line-height:1.15;margin-top:2pt">${escapeHtml(address)}</div><div style="font-size:11pt;line-height:1.15;white-space:pre-line">${escapeHtml(legal)}</div></td></tr></tbody>`;
        wordHeader.replaceWith(headerTable);
    }
    clone.querySelector('.letterhead-rules')?.remove();

    clone.querySelectorAll('dl').forEach((list) => {
        const cells = Array.from(list.children);
        const table = document.createElement('table');
        table.style.cssText =
            'width:100%;border-collapse:collapse;margin-left:12pt';
        const body = document.createElement('tbody');
        for (let index = 0; index < cells.length; index += 3) {
            const row = document.createElement('tr');
            [cells[index], cells[index + 1], cells[index + 2]].forEach(
                (cell, cellIndex) => {
                    if (!cell) return;
                    const td = document.createElement('td');
                    td.innerHTML = cell.innerHTML;
                    td.style.cssText =
                        cellIndex === 0
                            ? 'width:43mm;vertical-align:top;padding:1px 6pt 1px 0'
                            : cellIndex === 1
                              ? 'width:4mm;vertical-align:top;padding:1px'
                              : 'vertical-align:top;padding:1px';
                    row.appendChild(td);
                },
            );
            body.appendChild(row);
        }
        table.appendChild(body);
        list.replaceWith(table);
    });

    clone.querySelectorAll('.letter-signature > div.grid').forEach((grid) => {
        const spans = Array.from(grid.querySelectorAll(':scope > span'));
        const table = document.createElement('table');
        table.style.cssText = 'border-collapse:collapse;text-align:left';
        const body = document.createElement('tbody');
        for (let index = 0; index < spans.length; index += 3) {
            const row = document.createElement('tr');
            spans.slice(index, index + 3).forEach((span, cellIndex) => {
                const td = document.createElement('td');
                td.textContent = span.textContent;
                td.style.cssText =
                    cellIndex === 0
                        ? 'width:30mm;padding:0'
                        : cellIndex === 1
                          ? 'width:4mm;padding:0'
                          : 'padding:0';
                row.appendChild(td);
            });
            body.appendChild(row);
        }
        table.appendChild(body);
        grid.replaceWith(table);
    });

    const pageSize = paperSize === 'a4' ? 'A4' : 'Legal';
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(filename)}</title><style>@page{size:${pageSize};margin:8mm 16mm 12mm}html,body{background:#fff!important}body{font-family:Arial,Helvetica,sans-serif;font-size:12pt;line-height:1.4;color:#000}table{mso-table-lspace:0pt;mso-table-rspace:0pt;background-color:#fff}p{orphans:3;widows:3}</style></head><body style="background-color:#fff">${clone.innerHTML}</body></html>`;
    const blob = new Blob(['\ufeff', html], {
        type: 'application/msword;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${filename}.doc`;
    anchor.click();
    URL.revokeObjectURL(url);
}

export default function PrintLetterPage({
    letter,
    school,
    backUrl = null,
    verify_url = null,
}: Props) {
    const paperRef = useRef<HTMLElement>(null);
    const address = letter.school_address || school.address || '—';
    const city = (letter.school_city || school.city || 'Kisaran')
        .split(',')[0]
        .trim();
    const schoolName = letter.school_name || school.name;
    const logo = letter.school_logo_url || school.logo_url;
    const letterheadImage = school.letterhead_image_url || null;
    const letterheadName =
        letter.letterhead_name || school.letterhead_name || schoolName;
    const letterheadAddress =
        letter.letterhead_address || school.letterhead_address || address;
    const letterheadLegal =
        letter.letterhead_legal || school.letterhead_legal || '';
    const signingCaption =
        letter.signer_title.trim().toLocaleLowerCase('id-ID') ===
        'kepala sekolah'
            ? 'Kepala'
            : letter.signer_title;
    const paperSize = letter.paper_size === 'a4' ? 'a4' : 'legal';
    const certificateBody =
        letter.template_key === 'keterangan_aktif' ? (
            <ActiveCertificateBody
                signerName={letter.signer_name}
                signerTitle={letter.signer_title}
                schoolName={schoolName}
                schoolNpsn={letter.school_npsn || school.npsn}
                schoolAddress={`${address}${letter.school_city ? `, ${letter.school_city}` : ''}`}
                studentName={letter.student?.name ?? ''}
                gender={letter.student?.gender ?? '—'}
                birthPlace={letter.student?.birth_place ?? null}
                birthDate={letter.student?.birth_date ?? null}
                className={letter.student?.class_name ?? null}
                majorName={letter.student?.major_name ?? null}
                studentAddress={letter.student?.address ?? null}
                academicYear={letter.academic_year}
                guardianName={letter.guardian?.name ?? null}
                guardianAddress={letter.guardian?.address ?? null}
                dateLabel={dateLabel}
            />
        ) : (
            <p className="text-justify whitespace-pre-line">
                {letter.rendered_body}
            </p>
        );

    return (
        <>
            <Head
                title={`${letter.number} — ${letter.template_name || 'Surat Keterangan Aktif'}`}
            />
            <style>{`
                @page { size: ${paperSize === 'legal' ? 'legal' : 'A4'}; margin: 0; }
                .letterhead-rules { display: grid; gap: 1mm; }
                .letterhead-rules > div:first-child { border-top: 1.5mm solid #000; }
                .letterhead-rules > div:last-child { border-top: 0.35mm solid #000; }
                @media print {
                    html, body, #app { margin: 0 !important; padding: 0 !important; background: #fff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                    .letter-print-shell { min-height: 0 !important; margin: 0 !important; padding: 0 !important; background: #fff !important; }
                    .letter-screen-actions { display: none !important; }
                    .letter-paper { width: ${paperSize === 'legal' ? '216mm' : '210mm'} !important; min-height: ${paperSize === 'legal' ? '356mm' : '297mm'} !important; margin: 0 !important; padding: 7mm 16mm 10mm !important; color: #000 !important; background: #fff !important; box-shadow: none !important; }
                    .letter-paper, .letter-paper * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                    .letterhead-rules { display: grid !important; gap: 1mm !important; break-inside: avoid; }
                    .letterhead-rules > div:first-child { border-top: 1.5mm solid #000 !important; }
                    .letterhead-rules > div:last-child { border-top: 0.35mm solid #000 !important; }
                }
            `}</style>
            <div className="letter-print-shell min-h-screen bg-slate-100 px-3 py-5 sm:px-6">
                <div className="letter-screen-actions mx-auto mb-4 flex max-w-[216mm] flex-wrap items-center justify-between gap-3">
                    <Button asChild variant="outline">
                        <Link href={backUrl ?? '/letters'}>
                            <ArrowLeft className="mr-2 size-4" />
                            {backUrl ? 'Kembali' : 'Agenda surat'}
                        </Link>
                    </Button>
                    <div className="flex flex-wrap gap-2">
                        {!backUrl && (
                            <Button
                                variant="outline"
                                onClick={() =>
                                    router.post(
                                        `/letters/${letter.id}/terbit`,
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                                disabled={letter.status === 'terkirim'}
                            >
                                <Check className="mr-2 size-4" />
                                {letter.status === 'terkirim'
                                    ? 'Sudah diterbitkan'
                                    : 'Tandai diterbitkan'}
                            </Button>
                        )}
                        <Button
                            variant="outline"
                            onClick={() =>
                                paperRef.current &&
                                void downloadWordDocument(
                                    paperRef.current,
                                    `Surat-${letter.number.replace(/[^a-zA-Z0-9-]/g, '-')}`,
                                    paperSize,
                                )
                            }
                        >
                            <FileText className="mr-2 size-4" />
                            Ekspor Word
                        </Button>
                        <Button onClick={() => window.print()}>
                            <Download className="mr-2 size-4" />
                            Ekspor PDF
                        </Button>
                    </div>
                </div>
                <article
                    ref={paperRef}
                    className={`letter-paper mx-auto min-h-[297mm] w-full ${paperSize === 'legal' ? 'min-h-[356mm] max-w-[216mm]' : 'max-w-[210mm]'} bg-white px-6 py-7 text-[12pt] leading-[1.35] text-black shadow-xl sm:px-[16mm] sm:py-[9mm]`}
                    style={{
                        fontFamily: 'Arial, Helvetica, sans-serif',
                        backgroundColor: '#fff',
                    }}
                >
                    <Letterhead
                        logo={logo}
                        name={letterheadName}
                        address={letterheadAddress}
                        legal={letterheadLegal}
                        image={letterheadImage}
                    />

                    <div className="py-5 text-center leading-tight">
                        <h2 className="text-[16pt] font-bold uppercase underline underline-offset-2">
                            {letter.template_name || 'Surat Keterangan Aktif'}
                        </h2>
                        <p className="mt-1">Nomor: {letter.number}</p>
                        {(letter.sifat || letter.lampiran) && (
                            <p className="mt-0.5 text-[11pt]">
                                {letter.sifat ? `Sifat: ${letter.sifat}` : ''}
                                {letter.sifat && letter.lampiran ? ' · ' : ''}
                                {letter.lampiran
                                    ? `Lampiran: ${letter.lampiran}`
                                    : ''}
                            </p>
                        )}
                        {letter.template_key !== 'keterangan_aktif' &&
                            letter.rendered_subject && (
                                <p className="mt-1">
                                    {letter.rendered_subject}
                                </p>
                            )}
                    </div>

                    {letter.rendered_body ? (
                        <>
                            {certificateBody}
                            <PartySignatures
                                templateKey={letter.template_key ?? ''}
                                studentName={letter.student?.name ?? null}
                                guardianName={letter.guardian?.name ?? null}
                            />
                            <LetterSignature
                                city={city}
                                date={dateLabel(letter.date)}
                                title={
                                    PARTY_TEMPLATES[letter.template_key ?? '']
                                        ? `Mengetahui, ${letter.signer_title}`
                                        : `${signingCaption} ${schoolName}`
                                }
                                signerName={letter.signer_name}
                                nuptk={letter.signer_nuptk}
                                signatureUrl={letter.signature_url}
                                stampUrl={letter.stamp_url}
                            />
                            <div className="mt-7 text-[9pt]">
                                Tembusan: Arsip
                            </div>
                        </>
                    ) : (
                        <>
                            <section className="space-y-2">
                                <p>Yang bertanda tangan di bawah ini:</p>
                                <dl className="ml-5 grid grid-cols-[43mm_4mm_1fr] gap-y-1">
                                    <dt>Nama</dt>
                                    <dd>:</dd>
                                    <dd className="font-bold">
                                        {letter.signer_name}
                                    </dd>
                                    <dt>Jabatan</dt>
                                    <dd>:</dd>
                                    <dd>{letter.signer_title}</dd>
                                    <dt>Pada sekolah</dt>
                                    <dd>:</dd>
                                    <dd>{schoolName}</dd>
                                    <dt>NPSN</dt>
                                    <dd>:</dd>
                                    <dd>
                                        {letter.school_npsn ||
                                            school.npsn ||
                                            '—'}
                                    </dd>
                                    <dt>Alamat</dt>
                                    <dd>:</dd>
                                    <dd>
                                        {address}
                                        {city ? `, ${city}` : ''}
                                    </dd>
                                </dl>
                            </section>

                            <section className="mt-5 space-y-2">
                                <p>
                                    Dengan ini menerangkan dengan sesungguhnya
                                    bahwa:
                                </p>
                                <dl className="ml-5 grid grid-cols-[43mm_4mm_1fr] gap-y-1">
                                    <dt>Nama</dt>
                                    <dd>:</dd>
                                    <dd className="font-bold">
                                        {letter.student?.name ?? ''}
                                    </dd>
                                    <dt>Jenis Kelamin</dt>
                                    <dd>:</dd>
                                    <dd>{letter.student?.gender ?? '—'}</dd>
                                    <dt>Tempat / Tanggal Lahir</dt>
                                    <dd>:</dd>
                                    <dd>
                                        {letter.student?.birth_place || '—'},{' '}
                                        {dateLabel(
                                            letter.student?.birth_date ?? null,
                                        )}
                                    </dd>
                                    <dt>Kelas</dt>
                                    <dd>:</dd>
                                    <dd>{letter.student?.class_name || '—'}</dd>
                                    <dt>Program Keahlian</dt>
                                    <dd>:</dd>
                                    <dd>{letter.student?.major_name || '—'}</dd>
                                    <dt>Alamat</dt>
                                    <dd>:</dd>
                                    <dd>{letter.student?.address || '—'}</dd>
                                </dl>
                            </section>

                            <p className="mt-5 text-justify">
                                Bahwa nama tersebut di atas benar siswa aktif di{' '}
                                <strong>{schoolName}</strong> pada Tahun
                                Pelajaran{' '}
                                <strong>{letter.academic_year}</strong> dan
                                sampai dengan surat keterangan ini diterbitkan
                                masih tercatat sebagai peserta didik di sekolah
                                kami. Adapun data Orang Tua / Wali Siswa
                                tersebut adalah sebagai berikut:
                            </p>

                            <dl className="mt-2 ml-5 grid grid-cols-[43mm_4mm_1fr] gap-y-1">
                                <dt>Nama</dt>
                                <dd>:</dd>
                                <dd className="font-bold">
                                    {letter.guardian?.name || '—'}
                                </dd>
                                <dt>Alamat</dt>
                                <dd>:</dd>
                                <dd>{letter.guardian?.address || '—'}</dd>
                            </dl>

                            <p className="mt-4 text-justify">
                                Surat ini diterbitkan untuk keperluan{' '}
                                <strong>{letter.purpose}</strong>.
                            </p>
                            <p className="mt-2 text-justify">
                                Demikianlah surat keterangan ini dibuat dengan
                                sebenarnya untuk dapat dipergunakan seperlunya.
                            </p>

                            <LetterSignature
                                city={city}
                                date={dateLabel(letter.date)}
                                title={`${signingCaption} ${schoolName}`}
                                signerName={letter.signer_name}
                                nuptk={letter.signer_nuptk}
                                signatureUrl={letter.signature_url}
                                stampUrl={letter.stamp_url}
                            />

                            <div className="mt-7 text-[9pt]">
                                <p>Tembusan:</p>
                                <p className="ml-4">1. Arsip</p>
                            </div>
                        </>
                    )}

                    {verify_url && (
                        <div className="mt-6 flex items-center gap-3 text-[8pt]">
                            <QrCode
                                value={verify_url}
                                size={72}
                                alt="Kode QR verifikasi surat"
                            />
                            <p className="max-w-[70mm]">
                                Pindai kode ini untuk memeriksa keaslian surat
                                di situs sekolah.
                            </p>
                        </div>
                    )}
                </article>
            </div>
        </>
    );
}
