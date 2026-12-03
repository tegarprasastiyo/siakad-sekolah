export type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

const PREVIOUS_HINTS = ['previous', 'sebelumnya', '«', '&laquo;'];
const NEXT_HINTS = ['next', 'berikutnya', '»', '&raquo;'];

function toPath(url: string): string {
    try {
        const parsed = new URL(url);

        return `${parsed.pathname}${parsed.search}`;
    } catch {
        return url;
    }
}

function findPageUrl(
    links: readonly PaginationLink[],
    hints: readonly string[],
): string | null {
    const match = links.find(
        (link) =>
            link.url !== null &&
            hints.some((hint) => link.label.toLowerCase().includes(hint)),
    );

    return match?.url ? toPath(match.url) : null;
}

export function previousPageUrl(
    links: readonly PaginationLink[],
): string | null {
    return findPageUrl(links, PREVIOUS_HINTS);
}

export function nextPageUrl(links: readonly PaginationLink[]): string | null {
    return findPageUrl(links, NEXT_HINTS);
}
