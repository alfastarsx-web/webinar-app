import {useEffect, useState} from "react";
import {Dialog, Select, TextArea, TextInput} from "@gravity-ui/uikit";
import {useCreateWebinar, useUpdateWebinar} from "@/services/webinar/query.js";
import {palette} from "@/ui/constants.js";

function Field({label, children}) {
    return (
        <div>
            <div style={{fontSize: 12.5, fontWeight: 600, color: palette.muted, marginBottom: 6}}>{label}</div>
            {children}
        </div>
    )
}

const empty = {
    title: '', description: '', speakerName: '', speakerTitle: '', youtubeUrl: '',
    scheduledAt: '', videoControlMode: 'strict', chatMode: 'open', viewersExtra: '0', accessOpen: true,
}

export default function WebinarFormDialog({open, onClose, webinar}) {
    const create = useCreateWebinar()
    const update = useUpdateWebinar()
    const [form, setForm] = useState(empty)

    useEffect(() => {
        if (!open) return
        setForm(webinar ? {
            title: webinar.title ?? '',
            description: webinar.description ?? '',
            speakerName: webinar.speakerName ?? '',
            speakerTitle: webinar.speakerTitle ?? '',
            youtubeUrl: webinar.youtubeVideoId ? `https://youtu.be/${webinar.youtubeVideoId}` : '',
            scheduledAt: webinar.scheduledAt ? webinar.scheduledAt.slice(0, 16) : '',
            videoControlMode: webinar.videoControlMode ?? 'strict',
            chatMode: webinar.chatMode ?? 'open',
            viewersExtra: String(webinar.viewersExtra ?? 0),
            accessOpen: webinar.accessOpen ?? true,
        } : empty)
    }, [open, webinar])

    const set = (k, v) => setForm((f) => ({...f, [k]: v}))
    const loading = create.isPending || update.isPending

    const submit = () => {
        const payload = {
            title: form.title.trim(),
            description: form.description || undefined,
            speakerName: form.speakerName || undefined,
            speakerTitle: form.speakerTitle || undefined,
            youtubeUrl: form.youtubeUrl || undefined,
            scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : undefined,
            videoControlMode: form.videoControlMode,
            chatMode: form.chatMode,
            viewersExtra: Number(form.viewersExtra) || 0,
            accessOpen: form.accessOpen,
        }
        const done = () => onClose()
        if (webinar) update.mutate({id: webinar.id, data: payload}, {onSuccess: done})
        else create.mutate(payload, {onSuccess: done})
    }

    return (
        <Dialog open={open} onClose={onClose} size="m">
            <Dialog.Header caption={webinar ? 'Vebinarni tahrirlash' : 'Yangi vebinar'}/>
            <Dialog.Body>
                <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
                    <Field label="Vebinar nomi (mavzusi)">
                        <TextInput size="l" value={form.title} onUpdate={(v) => set('title', v)}/>
                    </Field>
                    <Field label="Qisqacha tavsif">
                        <TextArea size="l" minRows={2} value={form.description} onUpdate={(v) => set('description', v)}/>
                    </Field>
                    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12}}>
                        <Field label="Spiker ismi">
                            <TextInput size="l" value={form.speakerName} onUpdate={(v) => set('speakerName', v)}/>
                        </Field>
                        <Field label="Spiker lavozimi">
                            <TextInput size="l" value={form.speakerTitle} onUpdate={(v) => set('speakerTitle', v)}/>
                        </Field>
                    </div>
                    <Field label="YouTube efir havolasi">
                        <TextInput size="l" placeholder="https://youtube.com/live/… yoki VIDEO_ID"
                                   value={form.youtubeUrl} onUpdate={(v) => set('youtubeUrl', v)}/>
                    </Field>
                    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12}}>
                        <Field label="Boshlanish sanasi/vaqti">
                            <TextInput size="l" type="datetime-local" value={form.scheduledAt}
                                       onUpdate={(v) => set('scheduledAt', v)}/>
                        </Field>
                        <Field label="Boshlang‘ich qo‘shimcha son">
                            <TextInput size="l" type="number" value={form.viewersExtra}
                                       onUpdate={(v) => set('viewersExtra', v)}/>
                        </Field>
                    </div>
                    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12}}>
                        <Field label="Video boshqaruvi">
                            <Select size="l" width="max" value={[form.videoControlMode]}
                                    onUpdate={(v) => set('videoControlMode', v[0])}>
                                <Select.Option value="strict">Qattiq</Select.Option>
                                <Select.Option value="free">Erkin</Select.Option>
                            </Select>
                        </Field>
                        <Field label="Chat holati">
                            <Select size="l" width="max" value={[form.chatMode]} onUpdate={(v) => set('chatMode', v[0])}>
                                <Select.Option value="open">Ochiq</Select.Option>
                                <Select.Option value="slow">Sekin</Select.Option>
                                <Select.Option value="readonly">Faqat o‘qish</Select.Option>
                                <Select.Option value="disabled">O‘chirilgan</Select.Option>
                            </Select>
                        </Field>
                    </div>
                </div>
            </Dialog.Body>
            <Dialog.Footer
                onClickButtonCancel={onClose}
                onClickButtonApply={submit}
                textButtonApply={webinar ? 'Saqlash' : 'Yaratish'}
                textButtonCancel="Bekor qilish"
                propsButtonApply={{loading, disabled: !form.title.trim()}}
            />
        </Dialog>
    )
}
