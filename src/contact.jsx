// How people reach Delivagh. Used on the homepage, the footer and the legal pages.
export const CONTACT_WHATSAPP = "059 370 9856";
export const CONTACT_WHATSAPP_URL = "https://wa.me/233593709856";

export function WhatsAppLink({ children = CONTACT_WHATSAPP }) {
    return <a href={CONTACT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" style={{ whiteSpace: "nowrap" }}>{children}</a>;
}
