import {api} from "@/services/api.js";

export async function getWebinars(status) {
    const res = await api.get('admin/webinars', {params: status ? {status} : {}})
    return res.data
}

export async function getWebinar(id) {
    const res = await api.get(`admin/webinars/${id}`)
    return res.data
}

export async function createWebinar(data) {
    const res = await api.post('admin/webinars', data)
    return {...res.data, message: 'Vebinar yaratildi'}
}

export async function updateWebinar(id, data) {
    const res = await api.patch(`admin/webinars/${id}`, data)
    return {...res.data, message: 'Saqlandi'}
}

export async function startWebinar(id) {
    const res = await api.post(`admin/webinars/${id}/start`)
    return {...res.data, message: 'Efir boshlandi'}
}

export async function endWebinar(id) {
    const res = await api.post(`admin/webinars/${id}/end`)
    return {...res.data, message: 'Efir yakunlandi'}
}

export async function deleteWebinar(id) {
    const res = await api.delete(`admin/webinars/${id}`)
    return {...res.data, message: 'Vebinar o‘chirildi'}
}
