import { Link, router } from '@inertiajs/react';
import { ArrowRight, Clock, Inbox } from 'lucide-react';
import NewsShell from '@/components/news-shell';
import NewsCoverPlaceholder from '@/components/news-cover-placeholder';
import { Button } from '@/components/ui/button';
import { nextPageUrl, previousPageUrl } from '@/lib/pagination';
import type { NewsCard, Paginated } from '@/types';

type Props = {
    news: Paginated<NewsCard>;
};

function formatDate(value: string | null): string {
    if (!value) {
        return '';
    }

    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

export default function BeritaIndex({ news }: Props) {
    const goto = (url: string | null) => {
        if (url) {
            router.get(url, {}, { preserveScroll: true });
        }
    };

    const prev = previousPageUrl(news.links);
    const next = nextPageUrl(news.links);

    return (
        <NewsShell title="Berita Sekolah" active="berita">
            <section className="mx-auto w-full max-w-[1160px] px-6 pt-14 pb-8">
                <p className="text-[11px] font-bold tracking-[0.18em] text-primary uppercase">
                    Berita
                </p>
                <h1 className="mt-3 font-serif text-4xl font-medium tracking-[-0.03em] sm:text-5xl">
                    Kabar Terbaru Sekolah
                </h1>
                <p className="mt-4 max-w-2xl text-[15px] leading-[1.8] text-[#646464]">
                    Ikuti kegiatan, prestasi, dan pengumuman resmi sekolah —
                    ditulis langsung oleh tim pengelola website.
                </p>
            </section>

            <section className="mx-auto w-full max-w-[1160px] px-6 pb-20">
                {news.data.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
                        <Inbox className="size-8 text-[#a0a0a0]" />
                        <p className="text-[15px] font-medium">
                            Belum ada berita yang diterbitkan
                        </p>
                        <p className="max-w-md text-[14px] text-[#646464]">
                            Berita akan tampil di halaman ini begitu tim sekolah
                            menerbitkannya.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                        {news.data.map((item) => (
                            <article
                                key={item.id}
                                className="group flex flex-col overflow-hidden rounded-xl border border-[#e8e8e8] bg-white transition hover:-translate-y-0.5 hover:shadow-[0_16px_40px_-24px_rgba(0,0,0,0.4)]"
                            >
                                <Link
                                    href={`/berita/${item.slug}`}
                                    className="block aspect-[16/10] overflow-hidden bg-[#f2f2f2]"
                                >
                                    {item.cover_url ? (
                                        <img
                                            src={item.cover_url}
                                            alt={item.title}
                                            loading="lazy"
                                            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                                        />
                                    ) : (
                                        <NewsCoverPlaceholder />
                                    )}
                                </Link>

                                <div className="flex flex-1 flex-col p-5">
                                    <div className="flex items-center gap-3 text-[11px] font-semibold tracking-[0.1em] uppercase">
                                        <span className="text-primary">
                                            {item.category ?? 'Berita'}
                                        </span>
                                        <span className="text-[#b0b0b0]">
                                            {formatDate(
                                                item.published_at ??
                                                    item.created_at,
                                            )}
                                        </span>
                                    </div>

                                    <h2 className="mt-3 font-serif text-[21px] leading-[1.3] font-medium tracking-[-0.02em]">
                                        <Link
                                            href={`/berita/${item.slug}`}
                                            className="transition group-hover:text-primary"
                                        >
                                            {item.title}
                                        </Link>
                                    </h2>

                                    {item.excerpt && (
                                        <p className="mt-2 line-clamp-3 text-[14px] leading-[1.7] text-[#646464]">
                                            {item.excerpt}
                                        </p>
                                    )}

                                    <div className="mt-auto flex items-center justify-between pt-5 text-[13px]">
                                        <span className="inline-flex items-center gap-1.5 text-[#8a8a8a]">
                                            <Clock className="size-3.5" />
                                            {item.reading_time} menit baca
                                        </span>
                                        <Link
                                            href={`/berita/${item.slug}`}
                                            className="inline-flex items-center gap-1 font-semibold transition group-hover:text-primary"
                                        >
                                            Baca
                                            <ArrowRight className="size-3.5" />
                                        </Link>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                {(prev || next) && (
                    <div className="mt-12 flex items-center justify-center gap-4">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={!prev}
                            onClick={() => goto(prev)}
                        >
                            Sebelumnya
                        </Button>
                        <span className="text-[13px] text-[#646464]">
                            Halaman {news.current_page} dari {news.last_page}
                        </span>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={!next}
                            onClick={() => goto(next)}
                        >
                            Berikutnya
                        </Button>
                    </div>
                )}

                {news.total > 0 && (
                    <p className="mt-4 text-center text-[12px] text-[#a0a0a0]">
                        Menampilkan {news.data.length} dari {news.total} berita
                    </p>
                )}
            </section>
        </NewsShell>
    );
}
