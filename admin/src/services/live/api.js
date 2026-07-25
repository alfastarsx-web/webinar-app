import {api} from "@/services/api.js";

// ── Chat moderatsiya (TZ 3.6) ──
export async function getChatHistory(id, beforeId) {
    const res = await api.get(`admin/webinars/${id}/chat/messages`, {params: beforeId ? {beforeId} : {}})
    return res.data
}

export async function sendModeratorMessage(id, text, replyToMessageId) {
    const res = await api.post(`admin/webinars/${id}/chat/messages`, {text, replyToMessageId})
    return res.data
}

export async function announce(id, text) {
    const res = await api.post(`admin/webinars/${id}/chat/announce`, {text})
    return res.data
}

export async function deleteMessage(id, messageId) {
    return api.delete(`admin/webinars/${id}/chat/messages/${messageId}`)
}

export async function pinMessage(id, messageId) {
    return api.post(`admin/webinars/${id}/chat/messages/${messageId}/pin`)
}

export async function unpin(id) {
    return api.delete(`admin/webinars/${id}/chat/pin`)
}

export async function setChatMode(id, mode, slowSeconds) {
    return api.post(`admin/webinars/${id}/chat/mode`, {mode, slowSeconds})
}

export async function blockUser(id, userId, reason) {
    return api.post(`admin/webinars/${id}/chat/blocks`, {userId, reason})
}

// ── CTA (TZ 2.6) ──
export async function getCtas(id) {
    const res = await api.get(`admin/webinars/${id}/cta`)
    return res.data
}

export async function toggleCta(id, ctaId, isActive) {
    return api.patch(`admin/webinars/${id}/cta/${ctaId}/active`, {isActive})
}

// ── Slaydlar (TZ 3.5) ──
export async function getDecks(id) {
    const res = await api.get(`admin/webinars/${id}/decks`)
    return res.data
}

export async function getDeck(id, deckId) {
    const res = await api.get(`admin/webinars/${id}/decks/${deckId}`)
    return res.data
}

export async function gotoSlide(id, slideIndex, deckId) {
    return api.post(`admin/webinars/${id}/slide`, {slideIndex, deckId})
}

export async function uploadDeck(id, file) {
    const fd = new FormData()
    fd.append('file', file)
    const res = await api.post(`admin/webinars/${id}/decks`, fd)
    return res.data
}
