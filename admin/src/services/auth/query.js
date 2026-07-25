import {useInfoMutation} from "@/services/query.js";
import {signIn} from "@/services/auth/api.js";

export const useSignIn = () => useInfoMutation({
    queryKey: ['user'],
    mutationFn: signIn,
    onSuccess: (data) => {
        localStorage.setItem('access_token', data.accessToken)
        localStorage.setItem('refresh_token', data.refreshToken)
    },
})
