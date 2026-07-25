import {api} from "@/services/api.js";

// Joriy admin (GET /admin/auth/me -> {sub, email, role})
export async function getMe() {
    const res = await api.get('admin/auth/me')
    return res.data
}

// Moderator/admin foydalanuvchilar (TZ 3.9)
export async function getUsers() {
    const res = await api.get('admin/users')
    return res.data
}

export async function createUser(data) {
    const res = await api.post('admin/users', data)
    return {...res.data, message: 'Foydalanuvchi qo‘shildi'}
}

export async function updateUser(id, data) {
    const res = await api.patch(`admin/users/${id}`, data)
    return {...res.data, message: 'Saqlandi'}
}

export async function deleteUser(id) {
    const res = await api.delete(`admin/users/${id}`)
    return {...res.data, message: 'O‘chirildi'}
}
