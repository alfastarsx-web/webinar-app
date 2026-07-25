import {useEffect, useState} from "react";
import {Button, Dialog, Select, Spin, Table, Tab, TabList, TabPanel, TabProvider} from "@gravity-ui/uikit";
import {ArrowDownToLine} from "@gravity-ui/icons";
import {getLeads, getSummary, getViewerLog, downloadReport, updateLead} from "@/services/report/api.js";
import {toaster} from "@/services/toaster.js";
import {formatDuration, formatNumber} from "@/utils/lib.js";
import StatCard from "@/ui/components/stat-card/index.jsx";
import {palette} from "@/ui/constants.js";

const LEAD_STATUS = {new: 'Yangi', called: 'Qo‘ng‘iroq qilindi', won: 'Sotildi', lost: 'Rad etdi'}

export default function ReportDialog({open, onClose, webinar}) {
    const [tab, setTab] = useState('summary')
    const [summary, setSummary] = useState(null)
    const [viewers, setViewers] = useState([])
    const [leads, setLeads] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!open || !webinar) return
        setLoading(true)
        Promise.all([
            getSummary(webinar.id).catch(() => null),
            getViewerLog(webinar.id).catch(() => []),
            getLeads(webinar.id).catch(() => []),
        ]).then(([s, v, l]) => {
            setSummary(s); setViewers(v); setLeads(l); setLoading(false)
        })
    }, [open, webinar])

    const setStatus = async (id, status) => {
        setLeads((ls) => ls.map((l) => (l.id === id ? {...l, status} : l)))
        try {
            await updateLead(id, {status})
        } catch { /* toast handled elsewhere */ }
    }

    const exportXlsx = async (kind) => {
        try {
            await downloadReport(webinar.id, kind)
        } catch {
            toaster.add({name: `exp-${Date.now()}`, content: 'Eksport xatosi', theme: 'danger'})
        }
    }

    const maxRet = Math.max(1, ...((summary?.retention ?? []).map((r) => r.active)))

    const viewerCols = [
        {id: 'name', name: 'Ism'},
        {id: 'phone', name: 'Telefon', template: (r) => r.phone ?? '—'},
        {id: 'totalSeconds', name: 'Ko‘rgan', template: (r) => formatDuration(r.totalSeconds)},
        {id: 'sessions', name: 'Sessiya'},
        {id: 'messages', name: 'Xabar'},
        {id: 'ctaClicked', name: 'CTA', template: (r) => (r.ctaClicked ? '✓' : '—')},
        {id: 'device', name: 'Qurilma'},
    ]
    const leadCols = [
        {id: 'name', name: 'Ism', template: (r) => r.name ?? '—'},
        {id: 'phone', name: 'Telefon', template: (r) => r.phone ?? '—'},
        {id: 'ctaTitle', name: 'CTA'},
        {id: 'secondsSinceJoin', name: 'Efirdan', template: (r) => (r.secondsSinceJoin != null ? formatDuration(r.secondsSinceJoin) : '—')},
        {
            id: 'status', name: 'Holati', template: (r) => (
                <Select size="s" value={[r.status]} onUpdate={(v) => setStatus(r.id, v[0])} width={150}>
                    {Object.entries(LEAD_STATUS).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}
                </Select>
            ),
        },
    ]

    return (
        <Dialog open={open} onClose={onClose} size="l">
            <Dialog.Header caption="Hisobot" insertBefore={null}/>
            <Dialog.Body>
                <div style={{fontSize: 13, color: palette.muted, marginTop: -8, marginBottom: 14}}>{webinar?.title}</div>
                {loading ? (
                    <div style={{padding: 60, display: 'flex', justifyContent: 'center'}}><Spin size="l"/></div>
                ) : (
                    <TabProvider value={tab} onUpdate={setTab}>
                        <TabList>
                            <Tab value="summary">Umumiy</Tab>
                            <Tab value="viewers">Tomoshabinlar</Tab>
                            <Tab value="leads">Leadlar</Tab>
                        </TabList>

                        <div style={{marginTop: 16}}>
                            <TabPanel value="summary">
                                <div style={{display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12}}>
                                    <StatCard label="Noyob tomoshabin" value={formatNumber(summary?.uniqueViewers)}/>
                                    <StatCard label="Peak" value={formatNumber(summary?.peak)} color={palette.sky}/>
                                    <StatCard label="O‘rtacha ko‘rish" value={formatDuration(summary?.avgDurationSeconds)} color={palette.violet}/>
                                    <StatCard label="Konversiya" value={`${summary?.conversionPercent ?? 0}%`} color={palette.amber}/>
                                    <StatCard label="Chat xabarlari" value={formatNumber(summary?.chatMessages)}/>
                                    <StatCard label="Faol yozganlar" value={formatNumber(summary?.activeChatters)}/>
                                    <StatCard label="CTA bosilgan" value={formatNumber(summary?.ctaClicks)}/>
                                    <StatCard label="Leadlar" value={formatNumber(summary?.leads)} color={palette.emerald}/>
                                </div>
                                <div style={{background: '#fff', borderRadius: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', padding: 18, marginTop: 14}}>
                                    <div style={{fontSize: 12, fontWeight: 700, color: palette.muted, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12}}>
                                        Chiqib ketish grafigi
                                    </div>
                                    <div style={{display: 'flex', alignItems: 'flex-end', gap: 4, height: 120}}>
                                        {(summary?.retention ?? []).map((r, i) => (
                                            <div key={i} style={{flex: 1, height: `${(r.active / maxRet) * 100}%`, background: palette.indigo, opacity: 0.75, borderRadius: '3px 3px 0 0'}} title={`${r.t}% · ${r.active}`}/>
                                        ))}
                                    </div>
                                </div>
                            </TabPanel>

                            <TabPanel value="viewers">
                                <div style={{display: 'flex', justifyContent: 'flex-end', marginBottom: 10}}>
                                    <Button view="outlined" onClick={() => exportXlsx('viewers')}>
                                        <Button.Icon><ArrowDownToLine/></Button.Icon> Excel
                                    </Button>
                                </div>
                                <Table data={viewers} columns={viewerCols} getRowId={(r) => r.userId} width="max"/>
                            </TabPanel>

                            <TabPanel value="leads">
                                <div style={{display: 'flex', justifyContent: 'flex-end', marginBottom: 10}}>
                                    <Button view="outlined" onClick={() => exportXlsx('leads')}>
                                        <Button.Icon><ArrowDownToLine/></Button.Icon> Excel
                                    </Button>
                                </div>
                                <Table data={leads} columns={leadCols} getRowId={(r) => r.id} width="max"/>
                            </TabPanel>
                        </div>
                    </TabProvider>
                )}
            </Dialog.Body>
            <Dialog.Footer onClickButtonCancel={onClose} textButtonCancel="Yopish"/>
        </Dialog>
    )
}
