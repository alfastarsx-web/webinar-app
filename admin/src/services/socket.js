import {io} from "socket.io-client";

// Admin sifatida real-time ulanish (webinar:{id}:admins xonasi, TZ 4.3)
export function connectAdminSocket(webinarId) {
    const token = localStorage.getItem('access_token')
    return io('/', {
        path: '/socket.io',
        transports: ['websocket'],
        auth: {role: 'admin', token, webinarId},
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 30000,
    })
}
