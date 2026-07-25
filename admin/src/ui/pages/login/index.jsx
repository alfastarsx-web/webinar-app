import {useEffect} from "react";
import {useNavigate} from "react-router";
import {Controller, useForm} from "react-hook-form";
import {Button, Icon, TextInput} from "@gravity-ui/uikit";
import {Comments, Lock, Person, Video} from "@gravity-ui/icons";
import {useSignIn} from "@/services/auth/query.js";
import {BrandMark} from "@/ui/components/brand-logo/index.jsx";
import {palette} from "@/ui/constants.js";

const FEATURES = [
    {icon: Video, title: 'Jonli efir boshqaruvi', text: 'Slaydlar, ko‘rinish rejimi va CTA — bitta ekrandan'},
    {icon: Comments, title: 'Chat moderatsiyasi', text: 'Javob, qadash, bloklash va e’lonlar'},
    {icon: Person, title: 'Hisobotlar va leadlar', text: 'Tomoshabinlar, konversiya, Excel eksport'},
]

function FieldLabel({children}) {
    return <div style={{fontSize: 13, fontWeight: 600, color: palette.ink, marginBottom: 6}}>{children}</div>
}

export default function LoginPage() {
    const navigate = useNavigate()
    const signIn = useSignIn()

    const {control, handleSubmit, formState: {errors}} = useForm({
        defaultValues: {email: 'admin@webinar.uz', password: ''},
    })

    useEffect(() => {
        if (localStorage.getItem('access_token')) navigate('/', {replace: true})
    }, [navigate])

    const onSubmit = (data) => {
        signIn.mutate(data, {onSuccess: () => navigate('/', {replace: true})})
    }

    return (
        <div className="login-root">
            {/* Brand panel */}
            <div className="login-brand">
                <BrandMark size={44} radius={12}/>

                <div style={{maxWidth: 460}}>
                    <h1 style={{fontSize: 38, fontWeight: 800, lineHeight: 1.15, letterSpacing: '-0.02em'}}>
                        Jonli vebinarlarni boshqarishning eng oson yo'li
                    </h1>
                    <p style={{marginTop: 16, fontSize: 15, lineHeight: 1.6, color: 'rgba(255,255,255,0.6)'}}>
                        Vebinar Admin paneli — efir, slaydlar, chat va leadlarni bitta joydan boshqaring.
                    </p>

                    <div style={{marginTop: 36, display: 'flex', flexDirection: 'column', gap: 18}}>
                        {FEATURES.map((f) => (
                            <div key={f.title} style={{display: 'flex', alignItems: 'center', gap: 14}}>
                                <div style={{
                                    width: 42, height: 42, borderRadius: 12, flexShrink: 0,
                                    background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a5b4fc',
                                }}>
                                    <Icon data={f.icon} size={20}/>
                                </div>
                                <div>
                                    <div style={{fontWeight: 700, fontSize: 14.5}}>{f.title}</div>
                                    <div style={{fontSize: 13, color: 'rgba(255,255,255,0.5)'}}>{f.text}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div style={{fontSize: 12.5, color: 'rgba(255,255,255,0.35)'}}>
                    © {new Date().getFullYear()} MyTeacher — Vebinar Admin
                </div>
            </div>

            {/* Form panel */}
            <div className="login-form-panel">
                <div className="login-card">
                    <div style={{display: 'flex', justifyContent: 'center', marginBottom: 24}}>
                        <BrandMark size={52} radius={14}/>
                    </div>

                    <div style={{textAlign: 'center', marginBottom: 28}}>
                        <h2 style={{fontSize: 24, fontWeight: 800, color: palette.ink}}>Tizimga kirish</h2>
                        <p style={{marginTop: 6, fontSize: 14, color: palette.muted}}>
                            Admin panelga kirish uchun ma'lumotlaringizni kiriting
                        </p>
                    </div>

                    <form onSubmit={handleSubmit(onSubmit)} style={{display: 'flex', flexDirection: 'column', gap: 18}}>
                        <Controller
                            name="email"
                            control={control}
                            rules={{required: 'Email kiriting'}}
                            render={({field}) => (
                                <div>
                                    <FieldLabel>Email</FieldLabel>
                                    <TextInput
                                        {...field}
                                        size="xl"
                                        type="email"
                                        autoComplete="username"
                                        placeholder="admin@webinar.uz"
                                        startContent={<Icon data={Person} size={16}
                                                            style={{color: palette.mutedLight, marginLeft: 8}}/>}
                                        validationState={errors.email ? 'invalid' : undefined}
                                        errorMessage={errors.email?.message}
                                    />
                                </div>
                            )}
                        />

                        <Controller
                            name="password"
                            control={control}
                            rules={{required: 'Parol kiriting', minLength: {value: 4, message: 'Parol juda qisqa'}}}
                            render={({field}) => (
                                <div>
                                    <FieldLabel>Parol</FieldLabel>
                                    <TextInput
                                        {...field}
                                        size="xl"
                                        type="password"
                                        autoComplete="current-password"
                                        placeholder="••••••••"
                                        startContent={<Icon data={Lock} size={16}
                                                            style={{color: palette.mutedLight, marginLeft: 8}}/>}
                                        validationState={errors.password ? 'invalid' : undefined}
                                        errorMessage={errors.password?.message}
                                    />
                                </div>
                            )}
                        />

                        <Button type="submit" view="action" size="xl" width="max" loading={signIn.isPending}>
                            Kirish
                        </Button>
                    </form>

                    <p style={{marginTop: 20, textAlign: 'center', fontSize: 12.5, color: palette.mutedLight}}>
                        Kirishda muammo bo'lsa, tizim administratoriga murojaat qiling
                    </p>
                </div>
            </div>
        </div>
    )
}
