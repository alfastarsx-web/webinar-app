import {BrowserRouter, Navigate, Route, Routes} from "react-router";
import {ToasterComponent, ToasterProvider} from "@gravity-ui/uikit";
import {toaster} from "@/services/toaster.js";
import {AuthProvider} from "@/providers/auth.jsx";
import {HeaderProvider} from "@/providers/header.jsx";
import AppLayout from "@/ui/layouts/app-layout/index.jsx";
import LoginPage from "@/ui/pages/login/index.jsx";
import WebinarsPage from "@/ui/pages/webinars/index.jsx";
import LivePage from "@/ui/pages/live/index.jsx";
import UsersPage from "@/ui/pages/users/index.jsx";
import SettingsPage from "@/ui/pages/settings/index.jsx";

const RequireAuth = ({children}) => {
    if (!localStorage.getItem('access_token')) {
        return <Navigate to="/login" replace/>
    }
    return children
}

export default function App() {
    return (
        <ToasterProvider toaster={toaster}>
            <ToasterComponent/>
            <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
                <AuthProvider>
                    <HeaderProvider>
                        <Routes>
                            <Route path="/login" element={<LoginPage/>}/>
                            <Route element={<RequireAuth><AppLayout/></RequireAuth>}>
                                <Route path="/" element={<WebinarsPage/>}/>
                                <Route path="/webinars/:id/live" element={<LivePage/>}/>
                                <Route path="/users" element={<UsersPage/>}/>
                                <Route path="/settings" element={<SettingsPage/>}/>
                            </Route>
                            <Route path="*" element={<Navigate to="/" replace/>}/>
                        </Routes>
                    </HeaderProvider>
                </AuthProvider>
            </BrowserRouter>
        </ToasterProvider>
    )
}
