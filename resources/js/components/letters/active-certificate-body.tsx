type Row = { label: string; value: string; strong?: boolean };

function DataTable({ rows }: { rows: Row[] }) {
    return (
        <table className="w-full border-collapse text-left">
            <tbody>
                {rows.map((row, index) => (
                    <tr key={`${row.label}-${index}`}>
                        <td className="w-[43mm] py-[1px] pr-2 align-top">
                            {row.label}
                        </td>
                        <td className="w-[4mm] py-[1px] align-top">:</td>
                        <td
                            className={`py-[1px] align-top ${row.strong ? 'font-bold' : ''}`}
                        >
                            {row.value || '—'}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

export type ActiveCertificateBodyProps = {
    signerName: string;
    signerTitle: string;
    schoolName: string;
    schoolNpsn: string | null;
    schoolAddress: string;
    studentName: string;
    gender: string;
    birthPlace: string | null;
    birthDate: string | null;
    className: string | null;
    majorName: string | null;
    studentAddress: string | null;
    academicYear: string;
    guardianName: string | null;
    guardianAddress: string | null;
    dateLabel: (value: string | null) => string;
};

export default function ActiveCertificateBody(
    props: ActiveCertificateBodyProps,
) {
    return (
        <div className="space-y-[10px]">
            <section className="space-y-1">
                <p>Yang bertanda tangan di bawah ini:</p>
                <div className="pl-4">
                    <DataTable
                        rows={[
                            {
                                label: 'Nama',
                                value: props.signerName,
                                strong: true,
                            },
                            { label: 'Jabatan', value: props.signerTitle },
                            { label: 'Pada sekolah', value: props.schoolName },
                            { label: 'NPSN', value: props.schoolNpsn || '—' },
                            { label: 'Alamat', value: props.schoolAddress },
                        ]}
                    />
                </div>
            </section>
            <section className="space-y-1">
                <p>Dengan ini menerangkan dengan sesungguhnya bahwa:</p>
                <div className="pl-4">
                    <DataTable
                        rows={[
                            {
                                label: 'Nama',
                                value: props.studentName || '—',
                                strong: true,
                            },
                            { label: 'Jenis Kelamin', value: props.gender },
                            {
                                label: 'Tempat / Tanggal Lahir',
                                value: `${props.birthPlace || '—'}, ${props.dateLabel(props.birthDate)}`,
                            },
                            { label: 'Kelas', value: props.className || '—' },
                            {
                                label: 'Program Keahlian',
                                value: props.majorName || '—',
                            },
                            {
                                label: 'Alamat',
                                value: props.studentAddress || '—',
                            },
                        ]}
                    />
                </div>
            </section>
            <p className="text-justify">
                Bahwa nama tersebut di atas benar siswa aktif di{' '}
                <strong>{props.schoolName}</strong> pada{' '}
                <strong>Tahun Pelajaran {props.academicYear || '—'}</strong> dan
                sampai dengan surat keterangan ini diterbitkan masih tercatat
                sebagai peserta didik di sekolah kami. Adapun data Orang Tua /
                Wali Siswa tersebut adalah sebagai berikut:
            </p>
            <div className="pl-4">
                <DataTable
                    rows={[
                        {
                            label: 'Nama',
                            value: props.guardianName || '—',
                            strong: true,
                        },
                        {
                            label: 'Alamat',
                            value: props.guardianAddress || '—',
                        },
                    ]}
                />
            </div>
            <p className="text-justify">
                Demikianlah surat keterangan ini dibuat dengan sebenarnya untuk
                dapat dipergunakan seperlunya.
            </p>
        </div>
    );
}
