import {Icon} from "@gravity-ui/uikit";
import {palette} from "@/ui/constants.js";

// Metrik karta — yuqori urg'u chizig'i, qiymat, sub-matn (ai.myteacher.uz uslubida).
export default function StatCard({label, value, sub, color = palette.indigo, icon}) {
    return (
        <div style={{
            background: '#fff', borderRadius: 16, padding: '20px 24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column', gap: 12,
            borderTop: `4px solid ${color}`,
        }}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
                <span style={{
                    fontSize: 13, fontWeight: 600, color: palette.muted,
                    textTransform: 'uppercase', letterSpacing: '0.05em',
                }}>{label}</span>
                {icon && (
                    <div style={{background: color + '18', borderRadius: 10, padding: 8, color, display: 'flex'}}>
                        <Icon data={icon} size={16}/>
                    </div>
                )}
            </div>
            <div style={{fontSize: 32, fontWeight: 800, color: palette.ink, lineHeight: 1}}>{value}</div>
            {sub && <span style={{fontSize: 12, color: palette.mutedLight, fontWeight: 500}}>{sub}</span>}
        </div>
    )
}
