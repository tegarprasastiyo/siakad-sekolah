import QRCode from 'qrcode';

const options = {
    errorCorrectionLevel: 'M' as const,
    margin: 1,
    color: { dark: '#15161a', light: '#ffffff' },
};

export async function qrDataUrl(value: string, size = 256): Promise<string> {
    return QRCode.toDataURL(value, { ...options, width: size });
}

export async function downloadQrCode(
    value: string,
    filename: string,
    size = 1024,
): Promise<void> {
    const dataUrl = await qrDataUrl(value, size);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
