import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useState,
} from 'react';
import type { ReactNode } from 'react';

export type LandingLocale = 'id' | 'en';

const STORAGE_KEY = 'landing-locale';

type Dict = Record<string, string>;

const ID: Dict = {
    // Utilitas & navigasi
    'util.perpustakaan': 'Perpustakaan',
    'util.kesiswaan': 'Kesiswaan',
    'util.guru': 'Guru & Staf',
    'util.agenda': 'Agenda',
    'util.kontak': 'Kontak',
    'util.pmb': 'PMB',
    'nav.program': 'Program Keahlian',
    'nav.sistem': 'Sistem',
    'nav.profil': 'Profil',
    'nav.informasi': 'Informasi',
    'nav.kontak': 'Kontak',
    'nav.pmb': 'PMB',
    'auth.dashboard': 'Dashboard',
    'auth.masuk': 'Masuk',
    'brand.small': 'SEKOLAH MENENGAH KEJURUAN',
    'aria.search': 'Buka pencarian',
    'aria.menu': 'Buka menu',
    'aria.navMain': 'Navigasi utama',
    'aria.navMobile': 'Navigasi seluler',
    'aria.navFooter': 'Navigasi footer',
    'aria.social': 'Media sosial',
    'aria.marks': 'Penanda sekolah',
    'aria.legal': 'Tautan hukum',
    'aria.backToTop': 'Kembali ke atas',
    'search.prompt': 'Apa yang sedang Anda cari?',
    'search.placeholder': 'Cari program keahlian dan lainnya',
    'search.submit': 'Cari',
    'hero.cta.dashboard': 'Buka Dashboard',
    'hero.cta.explore': 'Masuk ke Sistem',
    'hero.cta.pmb': 'Daftar Sekarang',
    'hero.cta.brosur': 'Unduh Brosur PMB',
    'hero.slide.aria': 'Tampilkan gambar {n}',
    'head.title': 'Beranda',
    'programs.search.placeholder': 'Contoh: jaringan, pemrograman, akuntansi',
    'programs.search.aria': 'Telusuri program',
    'programs.count': '{count} program yang cocok',
    'programs.browse': 'Telusuri seluruh program keahlian',
    'programs.latest': 'Lihat informasi terbaru',
    'programs.subheading': 'Program & kegiatan di sekolah',
    'programs.empty':
        'Tidak ada program yang cocok dengan \u201c{query}\u201d. Coba kata kunci lain.',
    'kicker.academic': 'Akademik',
    'kicker.profile': 'Profil sekolah',
    'kicker.alumni': 'Komunitas selamanya',
    'kicker.industry': 'Mari bekerja sama',
    'link.sistem': 'Lihat sistem terpadu',
    'link.kontak': 'Hubungi kami',
    'link.selengkapnya': 'Selengkapnya',
    'link.kemitraan': 'Jalin kemitraan',
    'profile.eyebrow': 'Visi & Misi',
    'profile.vision': 'Visi',
    'profile.misi': 'Misi',
    'profile.historyEyebrow': 'Sejarah Singkat',
    'profile.historyTitle': 'Perjalanan sekolah',
    'organization.eyebrow': 'Orang-orang di balik layanan pendidikan',
    'organization.title': 'Struktur Organisasi',
    'organization.description':
        'Kenali pimpinan, tenaga pendidik, dan unit kerja SMK Swasta As Syifa Kisaran.',
    'organization.committee': 'Komite dan koordinasi',
    'organization.leadership': 'Bidang kepemimpinan',
    'organization.units': 'Unit dan layanan',
    'organization.teachers': 'Guru Kami',
    'organization.teachersDescription':
        'Daftar guru aktif yang tercatat pada data sekolah.',
    'organization.teachersEmpty': 'Belum ada data guru aktif yang ditampilkan.',
    'organization.supportStaff': 'Satpam & Customer Service',
    'organization.supportStaffDescription':
        'Petugas keamanan dan layanan informasi sekolah.',
    'stats.eyebrow': 'Lebih dari sekadar ijazah',
    'stats.title': 'Mengapa memilih kami?',
    'news.subtitle':
        'Ikuti informasi terbaru sekolah melalui pengumuman dan notifikasi sistem.',
    'news.contact': 'Hubungi sekolah',
    'news.badge': 'Berita · 0{n}',
    'news.readmore': 'Baca selengkapnya',
    'contact.need': 'Butuh',
    'contact.help': 'bantuan?',
    'contact.email': 'Surel',
    'contact.emailCta': 'Kirim surel',
    'contact.phone': 'Telepon',
    'contact.phoneCta': 'Hubungi kami',
    'contact.address': 'Alamat',
    'footer.group.links': 'Tautan',
    'footer.group.academic': 'Akademik',
    'footer.group.profile': 'Profil',
    'footer.group.contact': 'Kontak',
    'footer.email': 'Surel: {value}',
    'footer.phone': 'Telepon: {value}',
    'footer.site': 'Situs: {value}',
    'footer.hours': 'Lokasi & jam kerja',
    'footer.copyright': 'Hak cipta dilindungi.',
    backtotop: 'Kembali ke atas',
    'legal.disclaimer': 'Disclaimer',
    'legal.privacy': 'Kebijakan Privasi',
    'legal.accessibility': 'Aksesibilitas',
    'legal.feedback': 'Umpan balik',
    'legal.settings': 'Pengaturan privasi',

    // Konten default
    'hero.label': 'Sekolah Menengah Kejuruan',
    'hero.title': 'Terampil, berkarakter, siap kerja.',
    'hero.lede':
        'Pendidikan vokasi {name} — membekali murid dengan keterampilan praktik dan dasar keilmuan untuk dunia kerja.',
    'programs.eyebrow': 'Jelajahi',
    'programs.title': 'Temukan program keahlian',
    'levels.eyebrow': 'Cara belajar',
    'levels.title': 'Tingkat kelas',
    'events.eyebrow': 'Kegiatan Sekolah',
    'events.title': 'Kalender dan agenda kegiatan',
    'events.body':
        'Ekstrakurikuler, praktik kerja lapangan, perlombaan, hingga pekan kreativitas — seluruh kegiatan sekolah terjadwal dalam satu kalender yang mudah dipantau murid, guru, dan orang tua.',
    'events.link': 'Lihat agenda kegiatan',
    'academic.title': 'Akademik',
    'academic.body':
        'Dari presensi hingga rapor, seluruh proses belajar mengajar tercatat rapi dan mudah diakses oleh guru, murid, dan orang tua.',
    'profile.title': 'Profil sekolah',
    'profile.body':
        '{name} berkomitmen menyelenggarakan pendidikan vokasi yang berkarakter, terampil, dan siap menghadapi dunia kerja.',
    'system.eyebrow': 'Satu sistem',
    'system.title': 'Sistem informasi terpadu',
    'system.subtitle':
        'Presensi, nilai, materi, tugas, jadwal, serta komunikasi sekolah dalam satu tempat yang rapi dan mudah digunakan.',
    'alumni.title': 'Alumni & dunia kerja',
    'alumni.body':
        'Mendukung lulusan untuk melanjutkan studi maupun memasuki dunia kerja melalui pembekalan keterampilan dan kemitraan industri.',
    'industry.title': 'Kemitraan industri',
    'industry.body':
        'Bersama mitra dunia usaha dan dunia industri, sekolah menghadirkan pengalaman belajar yang nyata bagi murid.',
    'news.eyebrow': 'Informasi',
    'news.title': 'Kabar dan pengumuman',
    'contact.heading': 'Hubungi kami',
    'footer.tagline':
        'Menyelenggarakan pendidikan vokasi yang berkarakter, terampil, dan siap menghadapi dunia kerja.',

    // Item default
    'area.tkj': 'Teknik Komputer dan Jaringan',
    'area.rpl': 'Rekayasa Perangkat Lunak',
    'area.akl': 'Akuntansi dan Keuangan Lembaga',
    'area.umum': 'Mata Pelajaran Umum',
    'area.ekskul': 'Ekstrakurikuler',
    'area.pkl': 'Praktik Kerja Lapangan',
    'level.x': 'Kelas X',
    'level.xi': 'Kelas XI',
    'level.xii': 'Kelas XII',
    'level.pkl': 'Praktik Kerja Lapangan',
    'academic.link.1': 'Presensi harian per kelas',
    'academic.link.2': 'Nilai harian, tugas, UTS, UAS, dan rapor',
    'academic.link.3': 'Materi ajar dan pengumpulan tugas',
    'academic.link.4': 'Jadwal pelajaran per kelas dan guru',
    'profile.link.1': 'Visi, misi, dan identitas sekolah',
    'profile.link.2': 'Tenaga pendidik dan kependidikan',
    'profile.link.3': 'Fasilitas dan sarana praktik',
    'profile.link.4': 'Prestasi dan capaian siswa',
    'profile.visionText':
        'Menjadi sekolah menengah kejuruan unggulan yang menghasilkan lulusan berkarakter, kompeten, dan berdaya saing di dunia kerja.',
    'profile.mission.1':
        'Menyelenggarakan pendidikan vokasi yang selaras dengan kebutuhan dunia usaha dan dunia industri.',
    'profile.mission.2':
        'Membentuk karakter dan akhlak mulia murid melalui pembiasaan dan keteladanan.',
    'profile.mission.3':
        'Mengembangkan kompetensi keahlian murid melalui pembelajaran praktik dan sertifikasi.',
    'profile.mission.4':
        'Membangun kemitraan dengan industri untuk praktik kerja lapangan dan penyaluran lulusan.',
    'profile.history':
        'SMKS As Syifa Kisaran hadir sebagai sekolah menengah kejuruan yang berfokus pada pengembangan keterampilan praktik dan karakter murid. Dengan program keahlian Teknik Komputer dan Jaringan, Rekayasa Perangkat Lunak, serta Akuntansi dan Keuangan Lembaga, sekolah terus berbenah menghadirkan pembelajaran yang relevan dengan kebutuhan dunia kerja.',
    'alumni.link.1': 'Bimbingan karier dan bursa kerja',
    'alumni.link.2': 'Praktik kerja lapangan di industri',
    'alumni.link.3': 'Jejaring alumni',
    'industry.link.1': 'Kerja sama praktik kerja lapangan',
    'industry.link.2': 'Kelas industri dan guru tamu',
    'industry.link.3': 'Penyaluran lulusan',
    'stat.1.title': '3 Program Keahlian',
    'stat.1.description':
        'Teknik Komputer dan Jaringan, Rekayasa Perangkat Lunak, serta Akuntansi dan Keuangan Lembaga.',
    'stat.1.note': 'TKJ · RPL · AKL',
    'stat.2.title': '1 Sistem Terpadu',
    'stat.2.description':
        'Seluruh kegiatan akademik dan komunikasi sekolah dikelola dalam satu sistem yang terintegrasi.',
    'stat.2.note': 'SIAKAD SMKS AS SYIFA KISARAN',
    'system.card.1.title': 'Akademik',
    'system.card.1.description':
        'Nilai, rapor, materi, tugas, dan jadwal pelajaran dalam satu tempat.',
    'system.card.2.title': 'Presensi & Jurnal',
    'system.card.2.description':
        'Kehadiran harian murid serta catatan jurnal mengajar guru.',
    'system.card.3.title': 'Komunikasi',
    'system.card.3.description':
        'Pengumuman, notifikasi, dan pesan internal antar pengguna sistem.',
    'news.item.1.title': 'Sistem informasi akademik mulai digunakan',
    'news.item.1.description':
        'Kegiatan akademik harian kini dikelola secara digital dan terintegrasi.',
    'news.item.2.title': 'Panduan akses untuk guru dan murid',
    'news.item.2.description':
        'Langkah mudah mengakses presensi, materi, tugas, dan nilai.',
    'news.item.3.title': 'Kabar dan pengumuman sekolah',
    'news.item.3.description':
        'Ikuti informasi terbaru sekolah melalui fitur pengumuman dan notifikasi.',
    // Pembaruan landing: utilitas, CTA, footer
    'util.berita': 'Berita',
    'util.statusPmb': 'Cek Status PMB',
    'news.all': 'Semua berita',
    'contact.whatsappCta': 'Chat WhatsApp',
    'cta.eyebrow': 'Penerimaan Murid Baru',
    'cta.title': 'Siap bergabung dengan {name}?',
    'cta.body':
        'Daftar secara daring, pantau status pendaftaran, dan unduh brosur lengkap program keahlian.',
    'cta.primary': 'Daftar sekarang',
    'cta.status': 'Cek status',
    'cta.brochure': 'Unduh brosur',
    'footer.group.explore': 'Jelajahi',
    'footer.group.services': 'Layanan',
    'footer.service.pmb': 'Pendaftaran murid baru',
    'footer.service.status': 'Cek status pendaftaran',
    'footer.service.news': 'Berita & pengumuman',
    'footer.service.brochure': 'Unduh brosur PMB',
    'footer.service.login': 'Masuk SIAKAD',
    'footer.whatsapp': 'Chat via WhatsApp',
    'footer.map.open': 'Buka di Google Maps',
    'footer.map.iframe': 'Peta lokasi {name}',
    'aria.skip': 'Lewati ke konten utama',
    'aria.navUtility': 'Tautan cepat',
};

const EN: Dict = {
    'util.perpustakaan': 'Library',
    'util.kesiswaan': 'Student Affairs',
    'util.guru': 'Teachers & Staff',
    'util.agenda': 'Agenda',
    'util.kontak': 'Contact',
    'util.pmb': 'Admissions',
    'nav.program': 'Study Programs',
    'nav.sistem': 'System',
    'nav.profil': 'Profile',
    'nav.informasi': 'Information',
    'nav.kontak': 'Contact',
    'nav.pmb': 'Admissions',
    'auth.dashboard': 'Dashboard',
    'auth.masuk': 'Sign in',
    'brand.small': 'VOCATIONAL HIGH SCHOOL',
    'aria.search': 'Open search',
    'aria.menu': 'Open menu',
    'aria.navMain': 'Main navigation',
    'aria.navMobile': 'Mobile navigation',
    'aria.navFooter': 'Footer navigation',
    'aria.social': 'Social media',
    'aria.marks': 'School marks',
    'aria.legal': 'Legal links',
    'aria.backToTop': 'Back to top',
    'search.prompt': 'What are you looking for?',
    'search.placeholder': 'Search study programs and more',
    'search.submit': 'Search',
    'hero.cta.dashboard': 'Open Dashboard',
    'hero.cta.explore': 'Sign in',
    'hero.cta.pmb': 'Apply Now',
    'hero.cta.brosur': 'Download PMB Brochure',
    'hero.slide.aria': 'Show image {n}',
    'head.title': 'Home',
    'programs.search.placeholder': 'e.g. networking, programming, accounting',
    'programs.search.aria': 'Browse programs',
    'programs.count': '{count} matching programs',
    'programs.browse': 'Browse all study programs',
    'programs.latest': 'See the latest information',
    'programs.subheading': 'Programs & activities at school',
    'programs.empty':
        'No program matches \u201c{query}\u201d. Try another keyword.',
    'kicker.academic': 'Academic',
    'kicker.profile': 'School profile',
    'kicker.alumni': 'A lifelong community',
    'kicker.industry': 'Let us work together',
    'link.sistem': 'See the integrated system',
    'link.kontak': 'Contact us',
    'link.selengkapnya': 'Learn more',
    'link.kemitraan': 'Build a partnership',
    'profile.eyebrow': 'Vision & Mission',
    'profile.vision': 'Vision',
    'profile.misi': 'Mission',
    'profile.historyEyebrow': 'Brief History',
    'profile.historyTitle': 'The school journey',
    'organization.eyebrow': 'The people behind our school',
    'organization.title': 'School Organization',
    'organization.description':
        'Meet the school leaders, educators, and service teams at SMK Swasta As Syifa Kisaran.',
    'organization.committee': 'Committee & coordination',
    'organization.leadership': 'School leadership',
    'organization.units': 'Teams & services',
    'organization.teachers': 'Our Teachers',
    'organization.teachersDescription':
        'Active teachers listed in the school records.',
    'organization.teachersEmpty':
        'There are no active teacher records to display yet.',
    'organization.supportStaff': 'Security & Customer Service',
    'organization.supportStaffDescription':
        'School security and information service staff.',
    'stats.eyebrow': 'More than a diploma',
    'stats.title': 'Why choose us?',
    'news.subtitle':
        'Follow the latest school information through announcements and system notifications.',
    'news.contact': 'Contact the school',
    'news.badge': 'News · 0{n}',
    'news.readmore': 'Read more',
    'contact.need': 'Need',
    'contact.help': 'help?',
    'contact.email': 'Email',
    'contact.emailCta': 'Send email',
    'contact.phone': 'Phone',
    'contact.phoneCta': 'Contact us',
    'contact.address': 'Address',
    'footer.group.links': 'Links',
    'footer.group.academic': 'Academic',
    'footer.group.profile': 'Profile',
    'footer.group.contact': 'Contact',
    'footer.email': 'Email: {value}',
    'footer.phone': 'Phone: {value}',
    'footer.site': 'Site: {value}',
    'footer.hours': 'Location & office hours',
    'footer.copyright': 'All rights reserved.',
    backtotop: 'Back to top',
    'legal.disclaimer': 'Disclaimer',
    'legal.privacy': 'Privacy Policy',
    'legal.accessibility': 'Accessibility',
    'legal.feedback': 'Feedback',
    'legal.settings': 'Privacy settings',

    'hero.label': 'Vocational High School',
    'hero.title': 'Skilled, principled, and ready for work.',
    'hero.lede':
        'Vocational education at {name} — equipping students with practical skills and academic foundations for the world of work.',
    'programs.eyebrow': 'Explore',
    'programs.title': 'Find your study program',
    'levels.eyebrow': 'How we learn',
    'levels.title': 'Grade levels',
    'events.eyebrow': 'School Activities',
    'events.title': 'Calendar and activity agenda',
    'events.body':
        'Extracurriculars, internships, competitions, and creativity weeks — all school activities scheduled in one calendar that is easy for students, teachers, and parents to follow.',
    'events.link': 'View the activity agenda',
    'academic.title': 'Academic',
    'academic.body':
        'From attendance to report cards, the entire teaching and learning process is neatly recorded and easy for teachers, students, and parents to access.',
    'profile.title': 'School profile',
    'profile.body':
        '{name} is committed to delivering vocational education that is principled, skilled, and ready for the world of work.',
    'system.eyebrow': 'One system',
    'system.title': 'Integrated information system',
    'system.subtitle':
        'Attendance, grades, materials, assignments, schedules, and school communication in one neat and easy-to-use place.',
    'alumni.title': 'Alumni & the world of work',
    'alumni.body':
        'Supporting graduates to continue their studies or enter the world of work through skills preparation and industry partnerships.',
    'industry.title': 'Industry partnership',
    'industry.body':
        'Together with business and industry partners, the school delivers real learning experiences for students.',
    'news.eyebrow': 'Information',
    'news.title': 'News and announcements',
    'contact.heading': 'Contact us',
    'footer.tagline':
        'Delivering vocational education that is principled, skilled, and ready for the world of work.',

    'area.tkj': 'Computer and Network Engineering',
    'area.rpl': 'Software Engineering',
    'area.akl': 'Accounting and Institutional Finance',
    'area.umum': 'General Subjects',
    'area.ekskul': 'Extracurriculars',
    'area.pkl': 'Internship Program',
    'level.x': 'Grade X',
    'level.xi': 'Grade XI',
    'level.xii': 'Grade XII',
    'level.pkl': 'Internship Program',
    'academic.link.1': 'Daily attendance per class',
    'academic.link.2':
        'Daily grades, assignments, midterms, finals, and report cards',
    'academic.link.3': 'Learning materials and assignment submission',
    'academic.link.4': 'Class and teacher schedules',
    'profile.link.1': 'Vision, mission, and school identity',
    'profile.link.2': 'Teaching and education staff',
    'profile.link.3': 'Facilities and practice equipment',
    'profile.link.4': 'Student achievements',
    'profile.visionText':
        'To become a leading vocational high school producing graduates who are principled, competent, and competitive in the world of work.',
    'profile.mission.1':
        'Deliver vocational education aligned with the needs of the business and industrial world.',
    'profile.mission.2':
        'Shape students\u2019 character and noble morals through habituation and example.',
    'profile.mission.3':
        'Develop students\u2019 expertise through practical learning and certification.',
    'profile.mission.4':
        'Build partnerships with industry for internships and graduate placement.',
    'profile.history':
        'SMKS As Syifa Kisaran is a vocational high school focused on developing students\u2019 practical skills and character. With study programs in Computer and Network Engineering, Software Engineering, and Accounting and Institutional Finance, the school continues to improve by delivering learning relevant to the world of work.',
    'alumni.link.1': 'Career guidance and job fairs',
    'alumni.link.2': 'Internships in industry',
    'alumni.link.3': 'Alumni network',
    'industry.link.1': 'Internship cooperation',
    'industry.link.2': 'Industry classes and guest teachers',
    'industry.link.3': 'Graduate placement',
    'stat.1.title': '3 Study Programs',
    'stat.1.description':
        'Computer and Network Engineering, Software Engineering, and Accounting and Institutional Finance.',
    'stat.1.note': 'TKJ · RPL · AKL',
    'stat.2.title': '1 Integrated System',
    'stat.2.description':
        'All academic activities and school communication are managed in one integrated system.',
    'stat.2.note': 'SIAKAD SMKS AS SYIFA KISARAN',
    'system.card.1.title': 'Academic',
    'system.card.1.description':
        'Grades, report cards, materials, assignments, and schedules in one place.',
    'system.card.2.title': 'Attendance & Journal',
    'system.card.2.description':
        'Daily student attendance and teacher teaching journal records.',
    'system.card.3.title': 'Communication',
    'system.card.3.description':
        'Announcements, notifications, and internal messages among system users.',
    'news.item.1.title': 'The academic information system is now in use',
    'news.item.1.description':
        'Daily academic activities are now managed digitally and in an integrated way.',
    'news.item.2.title': 'Access guide for teachers and students',
    'news.item.2.description':
        'Easy steps to access attendance, materials, assignments, and grades.',
    'news.item.3.title': 'School news and announcements',
    'news.item.3.description':
        'Follow the latest school information through announcements and notifications.',
    // Landing refresh: utility, CTA, footer
    'util.berita': 'News',
    'util.statusPmb': 'Admission Status',
    'news.all': 'All news',
    'contact.whatsappCta': 'Chat on WhatsApp',
    'cta.eyebrow': 'New Student Admission',
    'cta.title': 'Ready to join {name}?',
    'cta.body':
        'Apply online, track your application, and download the full study program brochure.',
    'cta.primary': 'Apply now',
    'cta.status': 'Check status',
    'cta.brochure': 'Download brochure',
    'footer.group.explore': 'Explore',
    'footer.group.services': 'Services',
    'footer.service.pmb': 'New student admission',
    'footer.service.status': 'Check application status',
    'footer.service.news': 'News & announcements',
    'footer.service.brochure': 'Download admission brochure',
    'footer.service.login': 'Sign in to SIAKAD',
    'footer.whatsapp': 'Chat on WhatsApp',
    'footer.map.open': 'Open in Google Maps',
    'footer.map.iframe': 'Map of {name}',
    'aria.skip': 'Skip to main content',
    'aria.navUtility': 'Quick links',
};

const STRINGS: Record<LandingLocale, Dict> = { id: ID, en: EN };

type LandingLocaleContextValue = {
    locale: LandingLocale;
    setLocale: (locale: LandingLocale) => void;
    t: (key: string, vars?: Record<string, string | number>) => string;
};

const LandingLocaleContext = createContext<LandingLocaleContextValue | null>(
    null,
);

function readStoredLocale(): LandingLocale {
    if (typeof window === 'undefined') {
        return 'id';
    }

    try {
        return window.localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'id';
    } catch {
        return 'id';
    }
}

export function LandingLocaleProvider({ children }: { children: ReactNode }) {
    const [locale, setLocaleState] = useState<LandingLocale>(readStoredLocale);

    const setLocale = useCallback((next: LandingLocale) => {
        setLocaleState(next);

        try {
            window.localStorage.setItem(STORAGE_KEY, next);
        } catch {
            // localStorage tidak tersedia — abaikan.
        }
    }, []);

    const t = useCallback(
        (key: string, vars?: Record<string, string | number>) => {
            let value = STRINGS[locale][key] ?? ID[key] ?? key;

            if (vars) {
                for (const [name, replacement] of Object.entries(vars)) {
                    value = value.replace(`{${name}}`, String(replacement));
                }
            }

            return value;
        },
        [locale],
    );

    const contextValue = useMemo(
        () => ({ locale, setLocale, t }),
        [locale, setLocale, t],
    );

    return (
        <LandingLocaleContext.Provider value={contextValue}>
            {children}
        </LandingLocaleContext.Provider>
    );
}

export function useLandingLocale(): LandingLocaleContextValue {
    const context = useContext(LandingLocaleContext);

    if (!context) {
        throw new Error(
            'useLandingLocale harus dipakai di dalam LandingLocaleProvider.',
        );
    }

    return context;
}
