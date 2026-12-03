import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import {
    Bold,
    Eraser,
    Heading2,
    Heading3,
    Italic,
    Link2,
    List,
    ListOrdered,
    Pilcrow,
    Quote,
    Redo2,
    Strikethrough,
    Underline,
    Undo2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export type RichTextEditorProps = {
    value: string;
    onChange: (html: string) => void;
    placeholder?: string;
    minHeight?: number;
    disabled?: boolean;
    className?: string;
};

const ALLOWED_TAGS = new Set([
    'P',
    'BR',
    'STRONG',
    'B',
    'EM',
    'I',
    'U',
    'S',
    'DEL',
    'H2',
    'H3',
    'UL',
    'OL',
    'LI',
    'BLOCKQUOTE',
    'A',
]);

const DROP_TAGS = new Set([
    'SCRIPT',
    'STYLE',
    'META',
    'LINK',
    'IFRAME',
    'OBJECT',
    'EMBED',
    'SVG',
    'IMG',
    'VIDEO',
    'AUDIO',
    'FORM',
    'INPUT',
    'BUTTON',
    'SELECT',
    'TEXTAREA',
]);

const BLOCK_TAGS: Record<string, string> = {
    p: '<p>',
    h2: '<h2>',
    h3: '<h3>',
    quote: '<blockquote>',
};

const safeState = (command: string): boolean => {
    try {
        return document.queryCommandState(command);
    } catch {
        return false;
    }
};

const safeValue = (command: string): string => {
    try {
        return document.queryCommandValue(command).toLowerCase();
    } catch {
        return '';
    }
};

const sanitizeHtml = (html: string): string => {
    const source = new DOMParser().parseFromString(html, 'text/html');
    const clean = document.createElement('div');

    const walk = (from: Node, to: Node): void => {
        from.childNodes.forEach((child) => {
            if (child.nodeType === Node.TEXT_NODE) {
                to.appendChild(
                    document.createTextNode(child.textContent ?? ''),
                );
                return;
            }

            if (child.nodeType !== Node.ELEMENT_NODE) {
                return;
            }

            const element = child as HTMLElement;
            const tag = element.tagName.toUpperCase();

            if (DROP_TAGS.has(tag)) {
                return;
            }

            if (!ALLOWED_TAGS.has(tag)) {
                walk(element, to);
                return;
            }

            const alias =
                tag === 'B'
                    ? 'STRONG'
                    : tag === 'I'
                      ? 'EM'
                      : tag === 'DEL'
                        ? 'S'
                        : tag;
            const node = document.createElement(alias);

            if (tag === 'A') {
                const href = (element.getAttribute('href') ?? '').trim();
                if (/^(https?:|mailto:|\/|#)/i.test(href)) {
                    node.setAttribute('href', href);
                }
                node.setAttribute('rel', 'noopener noreferrer');
            }

            walk(element, node);
            to.appendChild(node);
        });
    };

    walk(source.body, clean);

    return clean.innerHTML;
};

function ToolButton({
    label,
    active = false,
    onClick,
    children,
}: {
    label: string;
    active?: boolean;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={label}
                    aria-pressed={active}
                    onClick={onClick}
                    className={cn(
                        'size-7',
                        active && 'bg-accent text-accent-foreground',
                    )}
                >
                    {children}
                </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">{label}</TooltipContent>
        </Tooltip>
    );
}

export default function RichTextEditor({
    value,
    onChange,
    placeholder = 'Tulis isi berita di sini...',
    minHeight = 340,
    disabled = false,
    className,
}: RichTextEditorProps) {
    const editorRef = useRef<HTMLDivElement | null>(null);
    const committed = useRef<string>('');
    const savedRange = useRef<Range | null>(null);
    const [empty, setEmpty] = useState(value.trim() === '');
    const [active, setActive] = useState<Record<string, boolean>>({});
    const [linkOpen, setLinkOpen] = useState(false);
    const [linkUrl, setLinkUrl] = useState('');

    useEffect(() => {
        const el = editorRef.current;
        if (!el) {
            return;
        }

        if (value !== committed.current) {
            committed.current = value;
            el.innerHTML = value;
        }

        setEmpty(el.textContent?.trim() === '');
    }, [value]);

    const refresh = useCallback(() => {
        const el = editorRef.current;
        const selection = document.getSelection();

        if (
            !el ||
            !selection?.anchorNode ||
            !el.contains(selection.anchorNode)
        ) {
            return;
        }

        const block = safeValue('formatBlock');

        setActive({
            bold: safeState('bold'),
            italic: safeState('italic'),
            underline: safeState('underline'),
            strike: safeState('strikeThrough'),
            ul: safeState('insertUnorderedList'),
            ol: safeState('insertOrderedList'),
            p: block === '' || block === 'p',
            h2: block === 'h2',
            h3: block === 'h3',
            quote: block === 'blockquote',
        });
    }, []);

    useEffect(() => {
        document.addEventListener('selectionchange', refresh);

        return () => document.removeEventListener('selectionchange', refresh);
    }, [refresh]);

    const emit = useCallback(() => {
        const el = editorRef.current;
        if (!el) {
            return;
        }

        const html = el.innerHTML;
        committed.current = html;
        setEmpty(el.textContent?.trim() === '');
        onChange(html);
    }, [onChange]);

    const exec = useCallback(
        (command: string, arg?: string) => {
            editorRef.current?.focus();
            document.execCommand(command, false, arg);
            emit();
            refresh();
        },
        [emit, refresh],
    );

    const captureRange = useCallback(() => {
        const el = editorRef.current;
        const selection = document.getSelection();

        if (!el || !selection || selection.rangeCount === 0) {
            return;
        }

        if (selection.anchorNode && el.contains(selection.anchorNode)) {
            savedRange.current = selection.getRangeAt(0).cloneRange();
        }
    }, []);

    const restoreRange = useCallback(() => {
        const range = savedRange.current;
        const selection = document.getSelection();

        if (!range || !selection) {
            return;
        }

        editorRef.current?.focus();
        selection.removeAllRanges();
        selection.addRange(range);
    }, []);

    const handlePaste = useCallback(
        (event: React.ClipboardEvent<HTMLDivElement>) => {
            event.preventDefault();

            const html = sanitizeHtml(event.clipboardData.getData('text/html'));
            const text = event.clipboardData.getData('text/plain');

            document.execCommand(
                'insertHTML',
                false,
                html || text.replace(/\n/g, '<br>'),
            );
            emit();
            refresh();
        },
        [emit, refresh],
    );

    const openLink = () => {
        captureRange();
        setLinkUrl('');
        setLinkOpen(true);
    };

    const applyLink = () => {
        const url = linkUrl.trim();
        setLinkOpen(false);

        if (!url || !/^(https?:\/\/|mailto:|\/|#)/i.test(url)) {
            return;
        }

        restoreRange();
        document.execCommand('createLink', false, url);
        emit();
        refresh();
    };

    return (
        <div className={cn('rounded-md border bg-background', className)}>
            <div className="flex flex-wrap items-center gap-0.5 border-b bg-muted/40 px-2 py-1.5">
                <ToolButton
                    label="Paragraf"
                    active={active.p}
                    onClick={() => exec('formatBlock', BLOCK_TAGS.p)}
                >
                    <Pilcrow className="size-3.5" />
                </ToolButton>
                <ToolButton
                    label="Judul 2"
                    active={active.h2}
                    onClick={() => exec('formatBlock', BLOCK_TAGS.h2)}
                >
                    <Heading2 className="size-3.5" />
                </ToolButton>
                <ToolButton
                    label="Judul 3"
                    active={active.h3}
                    onClick={() => exec('formatBlock', BLOCK_TAGS.h3)}
                >
                    <Heading3 className="size-3.5" />
                </ToolButton>
                <ToolButton
                    label="Kutipan"
                    active={active.quote}
                    onClick={() => exec('formatBlock', BLOCK_TAGS.quote)}
                >
                    <Quote className="size-3.5" />
                </ToolButton>

                <Separator orientation="vertical" className="mx-1 h-5" />

                <ToolButton
                    label="Tebal"
                    active={active.bold}
                    onClick={() => exec('bold')}
                >
                    <Bold className="size-3.5" />
                </ToolButton>
                <ToolButton
                    label="Miring"
                    active={active.italic}
                    onClick={() => exec('italic')}
                >
                    <Italic className="size-3.5" />
                </ToolButton>
                <ToolButton
                    label="Garis bawah"
                    active={active.underline}
                    onClick={() => exec('underline')}
                >
                    <Underline className="size-3.5" />
                </ToolButton>
                <ToolButton
                    label="Coret"
                    active={active.strike}
                    onClick={() => exec('strikeThrough')}
                >
                    <Strikethrough className="size-3.5" />
                </ToolButton>

                <Separator orientation="vertical" className="mx-1 h-5" />

                <ToolButton
                    label="Daftar"
                    active={active.ul}
                    onClick={() => exec('insertUnorderedList')}
                >
                    <List className="size-3.5" />
                </ToolButton>
                <ToolButton
                    label="Daftar nomor"
                    active={active.ol}
                    onClick={() => exec('insertOrderedList')}
                >
                    <ListOrdered className="size-3.5" />
                </ToolButton>
                <ToolButton label="Tautan" onClick={openLink}>
                    <Link2 className="size-3.5" />
                </ToolButton>

                <Separator orientation="vertical" className="mx-1 h-5" />

                <ToolButton
                    label="Bersihkan format"
                    onClick={() => exec('removeFormat')}
                >
                    <Eraser className="size-3.5" />
                </ToolButton>
                <ToolButton label="Urungkan" onClick={() => exec('undo')}>
                    <Undo2 className="size-3.5" />
                </ToolButton>
                <ToolButton label="Ulangi" onClick={() => exec('redo')}>
                    <Redo2 className="size-3.5" />
                </ToolButton>
            </div>

            <div className="relative">
                {empty && (
                    <div className="pointer-events-none absolute top-3 left-3 text-sm text-muted-foreground">
                        {placeholder}
                    </div>
                )}
                <div
                    ref={editorRef}
                    role="textbox"
                    aria-label={placeholder}
                    aria-multiline
                    contentEditable={!disabled}
                    suppressContentEditableWarning
                    spellCheck
                    onInput={emit}
                    onBlur={emit}
                    onKeyUp={refresh}
                    onMouseUp={refresh}
                    onPaste={handlePaste}
                    style={{ minHeight }}
                    className="article-body max-w-none overflow-y-auto px-3 py-3 text-sm outline-none"
                />
            </div>

            <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Sisipkan tautan</DialogTitle>
                        <DialogDescription>
                            Alamat diawali https://, mailto:, atau path relatif.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2">
                        <label
                            className="text-sm leading-none font-medium"
                            htmlFor="rte-link-url"
                        >
                            URL
                        </label>
                        <Input
                            id="rte-link-url"
                            value={linkUrl}
                            autoFocus
                            placeholder="https://contoh.com"
                            onChange={(event) => setLinkUrl(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault();
                                    applyLink();
                                }
                            }}
                        />
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setLinkOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button type="button" onClick={applyLink}>
                            Tautkan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
