import crypto from "crypto";
import QRCode from "qrcode";

export const generateTicketCredentials = async () => {
    const shortCode = crypto.randomBytes(4).toString("hex").toUpperCase;
    const ticketCode = `EVT-${shortCode}`;
    const qrToken = crypto.randomBytes(24).toString("hex");
    const qrDataUrl = await QRCode.toDataURL(qrToken);

    return { ticketCode, qrToken, qrDataUrl };
};