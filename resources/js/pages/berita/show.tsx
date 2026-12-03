import { Link } from '@inertiajs/react';
import { ArrowLeft, Clock, User } from 'lucide-react';
import NewsShell from '@/components/news-shell';
import NewsCoverPlaceholder from '@/components/news-cover-placeholder';
import type { NewsArticle, NewsCard } from '@/types';

type Props = {
    article: NewsArticle;
    related: NewsCard[];
    isPreview?: boolean;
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

export default function BeritaShow({
    article,
    related,
    isPreview = false,
}: Props) {
    return (
        <NewsShell title={article.title} active="berita">
            <article className="mx-auto w-full max-w-[820px] px-6 pt-12 pb-16">
                <Link
                    href={isPreview ? '/settings/berita' : '/berita'}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#646464] transition hover:text-primary"
                >
                    <ArrowLeft className="size-3.5" />
                    Semua berita
                </Link>

                {isPreview && (
                    <div className="mt-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
                        <strong>Pratinjau admin.</strong> Berita ini belum
                        tayang untuk pengunjung situs.
                    </div>
                )}

                <div className="mt-8 flex flex-wrap items-center gap-3 text-[11px] font-semibold tracking-[0.1em] uppercase">
                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-primary">
                        {article.category ?? 'Berita'}
                    </span>
                    <span className="text-[#a0a0a0]">
                        {formatDate(article.published_at ?? article.created_at)}
                    </span>
                </div>

                <h1 className="mt-5 font-serif text-3xl leading-[1.2] font-medium tracking-[-0.03em] sm:text-[42px]">
                    {article.title}
                </h1>

                {article.excerpt && (
                    <p className="mt-5 text-[17px] leading-[1.75] text-[#646464]">
                        {article.excerpt}
                    </p>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-[#eee] py-4 text-[13px] text-[#646464]">
                    {article.author && (
                        <span className="inline-flex items-center gap-1.5">
                            <User className="size-3.5 text-primary" />
                            {article.author.name}
                        </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3.5 text-primary" />
                        {article.reading_time} menit baca
                    </span>
                </div>

                {article.cover_url && (
                    <figure className="mt-8 overflow-hidden rounded-xl border border-[#e8e8e8] bg-[#f2f2f2]">
                        <img
                            src={article.cover_url}
                            alt={article.title}
                            className="h-full w-full object-cover"
                        />
                    </figure>
                )}

                <div
                    className="article-body mt-9 text-[16px] text-[#2b2b2b]"
                    dangerouslySetInnerHTML={{
                        __html: article.body ?? '<p>Belum ada isi berita.</p>',
                    }}
                />
            </article>

            {related.length > 0 && (
                <section className="border-t border-[#eee] bg-[#fafafa]">
                    <div className="mx-auto w-full max-w-[1160px] px-6 py-14">
                        <h2 className="font-serif text-2xl font-medium tracking-[-0.02em]">
                            Berita lainnya
                        </h2>

                        <div className="mt-7 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
                            {related.map((item) => (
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
                                        <span className="text-[11px] font-semibold tracking-[0.1em] text-primary uppercase">
                                            {item.category ?? 'Berita'}
                                        </span>
                                        <h3 className="mt-2 font-serif text-[19px] leading-[1.3] font-medium tracking-[-0.02em]">
                                            <Link
                                                href={`/berita/${item.slug}`}
                                                className="transition group-hover:text-primary"
                                            >
                                                {item.title}
                                            </Link>
                                        </h3>
                                        <span className="mt-auto pt-4 text-[12px] text-[#a0a0a0]">
                                            {formatDate(
                                                item.published_at ??
                                                    item.created_at,
                                            )}
                                        </span>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>
            )}
        </NewsShell>
    );
}
