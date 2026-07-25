import {useQuery} from "@tanstack/react-query";
import {useInfoMutation} from "@/services/query.js";
import {createUser, deleteUser, getMe, getUsers, updateUser} from "@/services/user/api.js";

export const useGetMe = () => useQuery({
    queryKey: ['user', 'me'],
    queryFn: getMe,
    enabled: !!localStorage.getItem('access_token'),
})

export const useGetUsers = () => useQuery({
    queryKey: ['users'],
    queryFn: getUsers,
})

export const useCreateUser = () => useInfoMutation({queryKey: ['users'], mutationFn: createUser})
export const useUpdateUser = () => useInfoMutation({queryKey: ['users'], mutationFn: ({id, data}) => updateUser(id, data)})
export const useDeleteUser = () => useInfoMutation({queryKey: ['users'], mutationFn: deleteUser})
