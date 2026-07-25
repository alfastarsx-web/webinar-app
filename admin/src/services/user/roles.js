export const ROLE = {
    ADMIN: 'admin',
    MODERATOR: 'moderator',
}

export function isAdmin(user) {
    return user?.role === ROLE.ADMIN
}

export const roleLabel = {
    admin: 'Administrator',
    moderator: 'Moderator',
}
