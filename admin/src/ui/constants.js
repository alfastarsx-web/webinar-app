import {Gear, PersonGear, Video} from "@gravity-ui/icons";

// Brand palette — ai.myteacher.uz admin dizayni bilan bir xil.
export const palette = {
    indigo: '#4f46e5',
    indigoDark: '#4338ca',
    indigoLight: '#eef2ff',
    emerald: '#10b981',
    amber: '#f59e0b',
    rose: '#f43f5e',
    sky: '#0ea5e9',
    violet: '#8b5cf6',
    sidebarBg: '#0f172a',
    sidebarBgSoft: '#1e293b',
    ink: '#0f172a',
    muted: '#64748b',
    mutedLight: '#94a3b8',
    surface: '#f0f2f8',
}

// Vebinar admin navigatsiyasi (ai.myteacher.uz IA uslubida)
export const NAV = [
    {id: 'webinars', label: 'Vebinarlar', path: '/', icon: Video},
    {id: 'users', label: 'Foydalanuvchilar', path: '/users', icon: PersonGear},
    {id: 'settings', label: 'Sozlamalar', path: '/settings', icon: Gear},
]
