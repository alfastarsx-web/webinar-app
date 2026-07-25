import {useEffect, useState} from "react";
import {Button, Dialog, Label, Select, TextInput} from "@gravity-ui/uikit";
import {Plus, TrashBin} from "@gravity-ui/icons";
import {useHeader} from "@/providers/header.jsx";
import {useCreateUser, useDeleteUser, useGetUsers, useUpdateUser} from "@/services/user/query.js";
import {formatDateTime} from "@/utils/lib.js";
import DataTableCard from "@/ui/components/data-table-card/index.jsx";
import ConfirmDialog from "@/ui/components/confirm-dialog/index.jsx";
import {palette} from "@/ui/constants.js";

function AddUserDialog({open, onClose}) {
    const create = useCreateUser()
    const [form, setForm] = useState({email: '', fullName: '', password: '', role: 'moderator'})
    const set = (k, v) => setForm((f) => ({...f, [k]: v}))

    useEffect(() => {
        if (open) setForm({email: '', fullName: '', password: '', role: 'moderator'})
    }, [open])

    return (
        <Dialog open={open} onClose={onClose} size="s">
            <Dialog.Header caption="Yangi moderator"/>
            <Dialog.Body>
                <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
                    <TextInput size="l" placeholder="Email" value={form.email} onUpdate={(v) => set('email', v)}/>
                    <TextInput size="l" placeholder="To‘liq ism" value={form.fullName} onUpdate={(v) => set('fullName', v)}/>
                    <TextInput size="l" type="password" placeholder="Parol (min 6)" value={form.password} onUpdate={(v) => set('password', v)}/>
                    <Select size="l" width="max" value={[form.role]} onUpdate={(v) => set('role', v[0])}>
                        <Select.Option value="moderator">Moderator</Select.Option>
                        <Select.Option value="admin">Administrator</Select.Option>
                    </Select>
                </div>
            </Dialog.Body>
            <Dialog.Footer
                onClickButtonCancel={onClose}
                onClickButtonApply={() => create.mutate(form, {onSuccess: onClose})}
                textButtonApply="Qo‘shish"
                textButtonCancel="Bekor qilish"
                propsButtonApply={{loading: create.isPending, disabled: !form.email || !form.password}}
            />
        </Dialog>
    )
}

export default function UsersPage() {
    const {setHeader} = useHeader()
    const {data: users, isLoading, error} = useGetUsers()
    const update = useUpdateUser()
    const del = useDeleteUser()

    const [addOpen, setAddOpen] = useState(false)
    const [delTarget, setDelTarget] = useState(null)

    useEffect(() => setHeader({title: 'Foydalanuvchilar'}), [setHeader])

    const columns = [
        {id: 'email', name: 'Email', template: (u) => <span style={{fontWeight: 600}}>{u.email}</span>},
        {id: 'fullName', name: 'Ism', template: (u) => u.fullName ?? '—'},
        {
            id: 'role', name: 'Rol', template: (u) => (
                <Label theme={u.role === 'admin' ? 'info' : 'unknown'} size="s">
                    {u.role === 'admin' ? 'Administrator' : 'Moderator'}
                </Label>
            ),
        },
        {id: 'lastLoginAt', name: 'Oxirgi kirish', template: (u) => (u.lastLoginAt ? formatDateTime(u.lastLoginAt) : '—')},
        {
            id: 'actions', name: '', align: 'end', template: (u) => (
                <div style={{display: 'flex', gap: 6, justifyContent: 'flex-end'}}>
                    <Button view="outlined" size="s"
                            onClick={() => update.mutate({id: u.id, data: {isActive: !u.isActive}})}>
                        {u.isActive ? 'Faolsizlantirish' : 'Faollashtirish'}
                    </Button>
                    <Button view="flat-danger" size="s" onClick={() => setDelTarget(u)}>
                        <Button.Icon><TrashBin/></Button.Icon>
                    </Button>
                </div>
            ),
        },
    ]

    return (
        <div>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20}}>
                <div>
                    <div style={{fontSize: 20, fontWeight: 800, color: palette.ink}}>Foydalanuvchilar</div>
                    <div style={{fontSize: 13, color: palette.muted}}>Moderator va administrator akkauntlari</div>
                </div>
                <Button view="action" size="l" onClick={() => setAddOpen(true)}>
                    <Button.Icon><Plus/></Button.Icon> Moderator
                </Button>
            </div>

            <DataTableCard
                data={users ?? []}
                columns={columns}
                isLoading={isLoading}
                error={error}
                searchOf={(u) => `${u.email} ${u.fullName ?? ''}`}
                emptyText="Foydalanuvchi yo‘q"
            />

            <AddUserDialog open={addOpen} onClose={() => setAddOpen(false)}/>
            <ConfirmDialog
                open={!!delTarget}
                loading={del.isPending}
                message={`${delTarget?.email} o‘chirilsinmi?`}
                onClose={() => setDelTarget(null)}
                onConfirm={() => del.mutate(delTarget.id, {onSuccess: () => setDelTarget(null)})}
            />
        </div>
    )
}
