import {useEffect, useState} from "react";
import {useNavigate} from "react-router";
import {Button, Label} from "@gravity-ui/uikit";
import {Gear, Pencil, Plus, TrashBin} from "@gravity-ui/icons";
import {useHeader} from "@/providers/header.jsx";
import {useDeleteWebinar, useGetWebinars} from "@/services/webinar/query.js";
import {formatDateTime, formatNumber} from "@/utils/lib.js";
import DataTableCard from "@/ui/components/data-table-card/index.jsx";
import ConfirmDialog from "@/ui/components/confirm-dialog/index.jsx";
import WebinarFormDialog from "@/ui/dialogs/webinar-form/index.jsx";
import ReportDialog from "@/ui/dialogs/report/index.jsx";
import {palette} from "@/ui/constants.js";

const STATUS = {
    draft: {label: 'Qoralama', theme: 'unknown'},
    scheduled: {label: 'Rejalashtirilgan', theme: 'warning'},
    live: {label: 'Jonli', theme: 'danger'},
    ended: {label: 'Yakunlangan', theme: 'normal'},
}

export default function WebinarsPage() {
    const {setHeader} = useHeader()
    const navigate = useNavigate()
    const {data, isLoading, error} = useGetWebinars()
    const del = useDeleteWebinar()

    const [formOpen, setFormOpen] = useState(false)
    const [editing, setEditing] = useState(null)
    const [report, setReport] = useState(null)
    const [delTarget, setDelTarget] = useState(null)

    useEffect(() => setHeader({title: 'Vebinarlar'}), [setHeader])

    const items = data?.items ?? []

    const columns = [
        {
            id: 'title', name: 'Nomi', template: (w) => (
                <div>
                    <div style={{fontWeight: 700, color: palette.ink}}>{w.title}</div>
                    {w.speakerName && <div style={{fontSize: 12, color: palette.mutedLight}}>{w.speakerName}</div>}
                </div>
            ),
        },
        {
            id: 'status', name: 'Holati', template: (w) => {
                const s = STATUS[w.status] ?? STATUS.draft
                return <Label theme={s.theme} size="s">{s.label}</Label>
            },
        },
        {id: 'scheduledAt', name: 'Sana', template: (w) => formatDateTime(w.scheduledAt)},
        {
            id: 'viewersExtra', name: 'Tomoshabin', align: 'center',
            template: (w) => (w.status === 'draft' ? '—' : formatNumber(w.viewersExtra || 0)),
        },
        {
            id: 'actions', name: '', align: 'end', template: (w) => (
                <div style={{display: 'flex', gap: 6, justifyContent: 'flex-end'}} onClick={(e) => e.stopPropagation()}>
                    <Button view="action" size="s" onClick={() => navigate(`/webinars/${w.id}/live`)}>
                        <Button.Icon><Gear/></Button.Icon> Boshqarish
                    </Button>
                    <Button view="outlined" size="s" onClick={() => setReport(w)}>Hisobot</Button>
                    <Button view="flat" size="s" onClick={() => { setEditing(w); setFormOpen(true) }}>
                        <Button.Icon><Pencil/></Button.Icon>
                    </Button>
                    <Button view="flat-danger" size="s" onClick={() => setDelTarget(w)}>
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
                    <div style={{fontSize: 20, fontWeight: 800, color: palette.ink}}>Vebinarlar</div>
                    <div style={{fontSize: 13, color: palette.muted}}>Barcha vebinarlar va ularni boshqarish</div>
                </div>
                <Button view="action" size="l" onClick={() => { setEditing(null); setFormOpen(true) }}>
                    <Button.Icon><Plus/></Button.Icon> Yangi vebinar
                </Button>
            </div>

            <DataTableCard
                data={items}
                columns={columns}
                isLoading={isLoading}
                error={error}
                searchOf={(w) => `${w.title} ${w.speakerName ?? ''}`}
                total={data?.total}
                emptyText="Hozircha vebinar yo‘q"
            />

            <WebinarFormDialog open={formOpen} webinar={editing} onClose={() => setFormOpen(false)}/>
            <ReportDialog open={!!report} webinar={report} onClose={() => setReport(null)}/>
            <ConfirmDialog
                open={!!delTarget}
                loading={del.isPending}
                title="Vebinarni o‘chirish"
                message={`"${delTarget?.title}" vebinari o‘chirilsinmi?`}
                onClose={() => setDelTarget(null)}
                onConfirm={() => del.mutate(delTarget.id, {onSuccess: () => setDelTarget(null)})}
            />
        </div>
    )
}
