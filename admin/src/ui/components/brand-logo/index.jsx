import {palette} from "@/ui/constants.js";

// Vebinar mark — video/efir glyph (ai.myteacher.uz mark uslubida).
export function BrandMark({size = 36, radius = 10, background = palette.indigo}) {
    const glyph = Math.round(size * 0.52)

    return (
        <div style={{
            width: size, height: size, borderRadius: radius, background,
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
            <svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="none"
                 stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="6" width="13" height="12" rx="2"/>
                <path d="m15 10 6-3v10l-6-3"/>
            </svg>
        </div>
    )
}

export default function BrandLogo({
                                      title = 'Vebinar',
                                      subtitle = 'Admin Panel',
                                      size = 36,
                                      titleColor = '#fff',
                                      subtitleColor = 'rgba(255,255,255,0.4)',
                                      background = palette.indigo,
                                  }) {
    return (
        <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
            <BrandMark size={size} background={background}/>
            <div>
                <div style={{fontWeight: 800, fontSize: 16, color: titleColor, lineHeight: 1.2}}>{title}</div>
                <div style={{fontSize: 11, color: subtitleColor, fontWeight: 500}}>{subtitle}</div>
            </div>
        </div>
    )
}
