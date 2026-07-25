import {NavLink, Outlet, useLocation} from "react-router";
import {Icon} from "@gravity-ui/uikit";
import {ArrowRightFromSquare, Bell, Magnifier} from "@gravity-ui/icons";
import {NAV, palette} from "@/ui/constants.js";
import {useAuth} from "@/providers/auth.jsx";
import {useHeader} from "@/providers/header.jsx";
import {roleLabel} from "@/services/user/roles.js";
import BrandLogo from "@/ui/components/brand-logo/index.jsx";

function NavItem({item}) {
    return (
        <NavLink to={item.path} end={item.path === '/'} style={{textDecoration: 'none'}}>
            {({isActive}) => (
                <div
                    style={{
                        display: 'flex', alignItems: 'center', gap: 10, width: '100%',
                        padding: '10px 12px', borderRadius: 10, marginBottom: 2, cursor: 'pointer',
                        background: isActive ? palette.indigo : 'transparent',
                        color: isActive ? '#fff' : 'rgba(255,255,255,0.5)',
                        fontWeight: isActive ? 700 : 600, fontSize: 14, transition: 'all 0.15s',
                    }}
                    onMouseEnter={(e) => {
                        if (isActive) return
                        e.currentTarget.style.background = 'rgba(255,255,255,0.07)'
                        e.currentTarget.style.color = 'rgba(255,255,255,0.9)'
                    }}
                    onMouseLeave={(e) => {
                        if (isActive) return
                        e.currentTarget.style.background = 'transparent'
                        e.currentTarget.style.color = 'rgba(255,255,255,0.5)'
                    }}
                >
                    <Icon data={item.icon} size={17}/>
                    {item.label}
                </div>
            )}
        </NavLink>
    )
}

export default function AppLayout() {
    const {user, logout} = useAuth()
    const {title} = useHeader()
    const location = useLocation()

    const activeNav = NAV.find((n) => n.path === location.pathname)
    const pageTitle = title || activeNav?.label || ''

    const displayName = user?.fullName || user?.email || 'Admin'
    const email = user?.email || 'admin@webinar.uz'
    const role = roleLabel[user?.role] || 'Administrator'
    const initials = displayName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()

    return (
        <div style={{display: 'flex', height: '100vh', overflow: 'hidden'}}>
            {/* SIDEBAR */}
            <div style={{
                width: 240, background: palette.sidebarBg, display: 'flex',
                flexDirection: 'column', flexShrink: 0, overflowY: 'auto',
            }}>
                <div style={{padding: '24px 20px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)'}}>
                    <BrandLogo/>
                </div>

                <nav style={{padding: '12px 10px', flex: 1}}>
                    {NAV.map((item) => <NavItem key={item.id} item={item}/>)}
                </nav>

                <div style={{
                    padding: '14px', borderTop: '1px solid rgba(255,255,255,0.06)',
                    display: 'flex', alignItems: 'center', gap: 10,
                }}>
                    <div style={{
                        width: 34, height: 34, borderRadius: 10,
                        background: 'linear-gradient(135deg,#4f46e5,#818cf8)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        flexShrink: 0, fontWeight: 800, fontSize: 12, color: '#fff',
                    }}>{initials}</div>
                    <div style={{flex: 1, minWidth: 0}}>
                        <div style={{fontSize: 13, fontWeight: 700, color: '#fff', lineHeight: 1.3}}>{displayName}</div>
                        <div style={{fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: 500}}>{role}</div>
                    </div>
                    <div
                        onClick={logout}
                        title="Chiqish"
                        style={{
                            width: 30, height: 30, borderRadius: 8, cursor: 'pointer', flexShrink: 0,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: 'rgba(255,255,255,0.5)', transition: 'all 0.15s',
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'rgba(255,255,255,0.08)'
                            e.currentTarget.style.color = '#fff'
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'transparent'
                            e.currentTarget.style.color = 'rgba(255,255,255,0.5)'
                        }}
                    >
                        <Icon data={ArrowRightFromSquare} size={16}/>
                    </div>
                </div>
            </div>

            {/* CONTENT */}
            <div style={{
                flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: palette.surface,
            }}>
                <div style={{
                    height: 60, background: '#fff', borderBottom: '1.5px solid #f1f5f9',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '0 28px', flexShrink: 0,
                }}>
                    <div style={{fontWeight: 800, fontSize: 16, color: palette.ink}}>{pageTitle}</div>
                    <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                        <div style={{
                            background: '#f8fafc', borderRadius: 10, padding: '8px 14px',
                            display: 'flex', alignItems: 'center', gap: 8, color: palette.mutedLight,
                        }}>
                            <Icon data={Magnifier} size={15}/>
                            <span style={{fontSize: 13, color: palette.mutedLight, fontWeight: 500}}>Qidirish...</span>
                        </div>
                        <div style={{position: 'relative'}}>
                            <div style={{
                                width: 36, height: 36, borderRadius: 10, background: '#f8fafc',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                cursor: 'pointer', color: palette.muted,
                            }}>
                                <Icon data={Bell} size={17}/>
                            </div>
                            <div style={{
                                position: 'absolute', top: 6, right: 6, width: 8, height: 8,
                                borderRadius: '50%', background: palette.rose, border: '2px solid #fff',
                            }}/>
                        </div>
                    </div>
                </div>

                <div style={{flex: 1, overflowY: 'auto', padding: '24px 28px'}}>
                    <Outlet/>
                </div>
            </div>
        </div>
    )
}
