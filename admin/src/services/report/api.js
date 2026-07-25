import {api} from "@/services/api.js";
import {baseApiUrl} from "@/services/config.js";

export async function getSummary(id) {
    const res = await api.get(`admin/webinars/${id}/report/summary`)
    return res.data
}

export async function getViewerLog(id) {
    const res = await api.get(`admin/webinars/${id}/report/viewers`)
    return res.data
}

export async function getLeads(id) {
    const res = await api.get(`admin/webinars/${id}/report/leads`)
    return res.data
}

export async function updateLead(leadId, data) {
    const res = await api.patch(`admin/leads/${leadId}`, data)
    return {...res.data, message: 'Holat yangilandi'}
}

// Excel eksport — auth header bilan blob yuklab olish
export async function downloadReport(id, kind) {
    const token = localStorage.getItem('access_token')
    const res = await fetch(`${baseApiUrl}/admin/webinars/${id}/report/${kind}?export=xlsx`, {
        headers: token ? {Authorization: `Bearer ${token}`} : {},
    })
    if (!res.ok) throw new Error('Eksport xatosi')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${kind === 'viewers' ? 'tomoshabinlar' : 'leadlar'}.xlsx`
    a.click()
    URL.revokeObjectURL(url)
}
