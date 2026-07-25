import {api} from "@/services/api.js";

// Vebinar admin kirishi: POST /admin/auth/login {email, password}
// -> {accessToken, refreshToken, user}
export async function signIn(data) {
    const res = await api.post('admin/auth/login', data)
    return res.data
}
