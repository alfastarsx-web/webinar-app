import {useEffect, useState} from "react";
import {Button, TextInput} from "@gravity-ui/uikit";
import {useHeader} from "@/providers/header.jsx";
import {useGetSettings, useUpdateSettings} from "@/services/settings/api.js";
import {palette} from "@/ui/constants.js";

export default function SettingsPage() {
    const {setHeader} = useHeader()
    const {data} = useGetSettings()
    const update = useUpdateSettings()
    const [webhook, setWebhook] = useState('')

    useEffect(() => setHeader({title: 'Sozlamalar'}), [setHeader])
    useEffect(() => {
        if (data) setWebhook(data.webhookUrl ?? '')
    }, [data])

    return (
        <div style={{maxWidth: 640}}>
            <div style={{marginBottom: 20}}>
                <div style={{fontSize: 20, fontWeight: 800, color: palette.ink}}>Sozlamalar</div>
                <div style={{fontSize: 13, color: palette.muted}}>Integratsiyalar va tizim sozlamalari</div>
            </div>

            <div style={{background: '#fff', borderRadius: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', padding: 22}}>
                <div style={{fontSize: 15, fontWeight: 700, color: palette.ink, marginBottom: 4}}>
                    Lead webhook (tashqi CRM)
                </div>
                <div style={{fontSize: 13, color: palette.muted, marginBottom: 14}}>
                    Har bir yangi lead shu URL'ga POST so‘rov bilan yuboriladi.
                </div>
                <div style={{display: 'flex', gap: 10}}>
                    <TextInput size="l" placeholder="https://crm.example.uz/webhooks/leads"
                               value={webhook} onUpdate={setWebhook}/>
                    <Button view="action" size="l" loading={update.isPending}
                            onClick={() => update.mutate({webhookUrl: webhook})}>
                        Saqlash
                    </Button>
                </div>
            </div>
        </div>
    )
}
