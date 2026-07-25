import {useEffect, useRef, useState} from "react";
import {useNavigate, useParams} from "react-router";
import {Button, Icon, Label, Select, TextInput} from "@gravity-ui/uikit";
import {ArrowLeft, ChevronLeft, ChevronRight, Pin, Play, Square, TrashBin, Ban} from "@gravity-ui/icons";
import {useHeader} from "@/providers/header.jsx";
import {getWebinar, startWebinar, endWebinar, updateWebinar} from "@/services/webinar/api.js";
import * as live from "@/services/live/api.js";
import {connectAdminSocket} from "@/services/socket.js";
import {baseCdnUrl} from "@/services/config.js";
import {formatNumber, timeShort} from "@/utils/lib.js";
import {palette} from "@/ui/constants.js";

const VIEW_MODES = [{v: 'video', t: 'Video'}, {v: 'slide', t: 'Slayd'}, {v: 'split', t: 'Split'}]
const CHAT_MODES = [{v: 'open', t: 'Ochiq'}, {v: 'slow', t: 'Sekin'}, {v: 'readonly', t: "Faqat o'qish"}, {v: 'disabled', t: "O'chiq"}]

function Card({title, children, style}) {
    return (
        <div style={{background: '#fff', borderRadius: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', padding: 14, ...style}}>
            {title && <div style={{fontSize: 11, fontWeight: 700, color: palette.muted, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10}}>{title}</div>}
            {children}
        </div>
    )
}

function Seg({options, value, onChange}) {
    return (
        <div style={{display: 'grid', gridTemplateColumns: `repeat(${options.length},1fr)`, gap: 6}}>
            {options.map((o) => (
                <button key={o.v} onClick={() => onChange(o.v)} style={{
                    padding: '8px 4px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12.5, fontWeight: 600,
                    background: value === o.v ? palette.indigo : '#f1f5f9',
                    color: value === o.v ? '#fff' : palette.muted, transition: 'all 0.15s',
                }}>{o.t}</button>
            ))}
        </div>
    )
}

export default function LivePage() {
    const {id} = useParams()
    const {setHeader} = useHeader()
    const navigate = useNavigate()
    const socketRef = useRef(null)
    const chatEndRef = useRef(null)

    const [webinar, setWebinar] = useState(null)
    const [messages, setMessages] = useState([])
    const [pinned, setPinned] = useState(null)
    const [stats, setStats] = useState(null)
    const [ctas, setCtas] = useState([])
    const [decks, setDecks] = useState([])
    const [pages, setPages] = useState([])
    const [slideIndex, setSlideIndex] = useState(0)
    const [extra, setExtra] = useState('0')
    const [chatText, setChatText] = useState('')
    const [announceMode, setAnnounceMode] = useState(false)
    const fileRef = useRef(null)

    useEffect(() => setHeader({title: 'Jonli boshqaruv', onBack: () => navigate('/')}), [setHeader, navigate])

    // Boshlang'ich yuklash + socket
    useEffect(() => {
        let active = true
        async function init() {
            const w = await getWebinar(id)
            if (!active) return
            setWebinar(w)
            setExtra(String(w.viewersExtra ?? 0))
            setSlideIndex(w.currentSlideIndex ?? 0)

            const [hist, ctaList, deckList] = await Promise.all([
                live.getChatHistory(id).catch(() => ({items: [], pinned: null})),
                live.getCtas(id).catch(() => []),
                live.getDecks(id).catch(() => []),
            ])
            if (!active) return
            setMessages(hist.items ?? [])
            setPinned(hist.pinned ?? null)
            setCtas(ctaList)
            setDecks(deckList)
            const ready = deckList.find((d) => d.id === w.activeDeckId) ?? deckList.find((d) => d.processingStatus === 'ready')
            if (ready) {
                const full = await live.getDeck(id, ready.id).catch(() => null)
                if (active && full) setPages(full.pages ?? [])
            }

            const s = connectAdminSocket(id)
            socketRef.current = s
            s.on('chat:message', (m) => setMessages((prev) => [...prev, m].slice(-300)))
            s.on('chat:delete', ({messageId}) => setMessages((prev) => prev.filter((m) => m.id !== messageId)))
            s.on('chat:pin', ({message}) => setPinned(message))
            s.on('admin:stats', (st) => setStats(st))
            s.on('viewers:update', (v) => setStats((prev) => ({...(prev ?? {}), ...v})))
            s.on('slide:change', ({slideIndex}) => setSlideIndex(slideIndex))
            s.on('deck:ready', async () => {
                const list = await live.getDecks(id).catch(() => [])
                setDecks(list)
            })
        }
        init()
        return () => {
            active = false
            socketRef.current?.disconnect()
        }
    }, [id])

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({behavior: 'smooth'})
    }, [messages.length])

    if (!webinar) return <div style={{padding: 40, color: palette.muted}}>Yuklanmoqda…</div>

    const isLive = webinar.status === 'live'
    const slideImg = pages[slideIndex]?.imageUrl
    const cdn = (u) => (u?.startsWith('http') ? u : `${baseCdnUrl}${u}`)

    const setView = (mode) => {
        setWebinar((w) => ({...w, viewMode: mode}))
        updateWebinar(id, {viewMode: mode})
    }
    const setChat = (mode) => {
        setWebinar((w) => ({...w, chatMode: mode}))
        live.setChatMode(id, mode)
    }
    const saveExtra = () => {
        const n = Number(extra) || 0
        setWebinar((w) => ({...w, viewersExtra: n}))
        updateWebinar(id, {viewersExtra: n})
    }
    const goto = (idx) => {
        const i = Math.max(0, Math.min(idx, pages.length - 1))
        setSlideIndex(i)
        live.gotoSlide(id, i, pages.length ? undefined : undefined)
    }
    const sendChat = () => {
        const t = chatText.trim()
        if (!t) return
        if (announceMode) live.announce(id, t)
        else live.sendModeratorMessage(id, t)
        setChatText('')
    }
    const onFile = async (e) => {
        const file = e.target.files?.[0]
        if (file) await live.uploadDeck(id, file)
        if (fileRef.current) fileRef.current.value = ''
    }

    const real = stats?.real ?? 0
    const extraN = stats?.extra ?? webinar.viewersExtra
    const total = stats?.total ?? real + extraN

    return (
        <div style={{display: 'flex', flexDirection: 'column', gap: 14, height: '100%'}}>
            {/* Toolbar */}
            <div style={{
                background: '#fff', borderRadius: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
                <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                    <Button view="flat" size="m" onClick={() => navigate('/')}><Button.Icon><ArrowLeft/></Button.Icon></Button>
                    <div>
                        <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                            <span style={{fontWeight: 800, fontSize: 15, color: palette.ink}}>{webinar.title}</span>
                            <Label theme={isLive ? 'danger' : webinar.status === 'ended' ? 'normal' : 'warning'} size="s">
                                {isLive ? 'Jonli' : webinar.status === 'ended' ? 'Yakunlangan' : 'Rejalashtirilgan'}
                            </Label>
                        </div>
                    </div>
                </div>
                {isLive ? (
                    <Button view="outlined-danger" size="l"
                            onClick={() => confirm('Efir yakunlansinmi?') && endWebinar(id).then((w) => setWebinar(w))}>
                        <Button.Icon><Square/></Button.Icon> Efirni yakunlash
                    </Button>
                ) : (
                    <Button view="action" size="l" onClick={() => startWebinar(id).then((w) => setWebinar(w))}>
                        <Button.Icon><Play/></Button.Icon> Efirni boshlash
                    </Button>
                )}
            </div>

            {/* 3 ustun */}
            <div style={{display: 'grid', gridTemplateColumns: '300px 1fr 300px', gap: 14, flex: 1, minHeight: 0}}>
                {/* CHAP */}
                <div style={{display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto'}}>
                    <Card title="Slaydlar">
                        {pages.length > 0 ? (
                            <>
                                <div style={{borderRadius: 10, overflow: 'hidden', border: '1px solid #eef2f7', marginBottom: 8}}>
                                    <img src={cdn(slideImg)} alt="" style={{width: '100%', aspectRatio: '16/9', objectFit: 'contain', background: '#0f172a'}}/>
                                </div>
                                <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                                    <Button view="outlined" size="s" disabled={slideIndex <= 0} onClick={() => goto(slideIndex - 1)}><Button.Icon><ChevronLeft/></Button.Icon></Button>
                                    <span style={{fontSize: 13, fontWeight: 700, color: palette.ink}}>{slideIndex + 1} / {pages.length}</span>
                                    <Button view="outlined" size="s" disabled={slideIndex >= pages.length - 1} onClick={() => goto(slideIndex + 1)}><Button.Icon><ChevronRight/></Button.Icon></Button>
                                </div>
                            </>
                        ) : (
                            <div style={{fontSize: 12.5, color: palette.mutedLight, marginBottom: 8}}>Prezentatsiya yuklanmagan</div>
                        )}
                        <input ref={fileRef} type="file" accept="application/pdf" style={{display: 'none'}} onChange={onFile}/>
                        <Button view="outlined" size="m" width="max" style={{marginTop: 8}} onClick={() => fileRef.current?.click()}>
                            PDF yuklash
                        </Button>
                    </Card>

                    <Card title="Ko'rinish">
                        <Seg options={VIEW_MODES} value={webinar.viewMode} onChange={setView}/>
                    </Card>

                    <Card title="Tomoshabinlar soni">
                        <div style={{display: 'flex', gap: 8}}>
                            <TextInput size="m" type="number" value={extra} onUpdate={setExtra}/>
                            <Button view="action" size="m" onClick={saveExtra}>Saqlash</Button>
                        </div>
                        <div style={{fontSize: 11, color: palette.mutedLight, marginTop: 8}}>Ko‘rinadigan = real + qo‘shimcha</div>
                    </Card>

                    <Card title="CTA tugmalari">
                        {ctas.length === 0 ? <div style={{fontSize: 12.5, color: palette.mutedLight}}>CTA yo‘q</div> :
                            ctas.map((c) => (
                                <label key={c.id} style={{display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', cursor: 'pointer'}}>
                                    <input type="checkbox" checked={c.isActive}
                                           onChange={(e) => {
                                               setCtas((list) => list.map((x) => x.id === c.id ? {...x, isActive: e.target.checked} : x))
                                               live.toggleCta(id, c.id, e.target.checked)
                                           }}/>
                                    <span style={{flex: 1, fontSize: 12.5, color: palette.ink, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}>{c.title}</span>
                                    <Label size="xs" theme="unknown">{c.type}</Label>
                                </label>
                            ))}
                    </Card>

                    <Card title="Chat rejimi">
                        <Seg options={CHAT_MODES} value={webinar.chatMode} onChange={setChat}/>
                    </Card>
                </div>

                {/* MARKAZ — chat */}
                <div style={{background: '#fff', borderRadius: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column', minHeight: 0}}>
                    <div style={{padding: '12px 16px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                        <span style={{fontWeight: 700, color: palette.ink}}>Jonli chat</span>
                        <span style={{fontSize: 12, color: palette.mutedLight}}>{messages.length} xabar</span>
                    </div>
                    {pinned && (
                        <div style={{margin: '8px 12px', padding: '8px 12px', background: palette.indigoLight, borderRadius: 10, display: 'flex', gap: 8, alignItems: 'flex-start'}}>
                            <Icon data={Pin} size={14} style={{color: palette.indigo, marginTop: 2}}/>
                            <div style={{flex: 1, minWidth: 0}}>
                                <div style={{fontSize: 11, fontWeight: 700, color: palette.indigo}}>{pinned.userName}</div>
                                <div style={{fontSize: 12.5, color: palette.ink}}>{pinned.text}</div>
                            </div>
                            <span style={{fontSize: 11, color: palette.muted, cursor: 'pointer'}} onClick={() => live.unpin(id)}>bekor</span>
                        </div>
                    )}
                    <div style={{flex: 1, overflowY: 'auto', padding: '8px 14px'}}>
                        {messages.map((m, i) => (
                            <div key={m.id ?? i} style={{padding: '6px 0', borderBottom: '1px solid #f8fafc'}}>
                                <div style={{display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2}}>
                                    <span style={{fontSize: 12.5, fontWeight: 700, color: m.isModerator ? palette.indigo : palette.ink}}>{m.userName}</span>
                                    {m.isModerator && <Label size="xs" theme="info">mod</Label>}
                                    {m.isAnnouncement && <Label size="xs" theme="warning">e'lon</Label>}
                                    <span style={{fontSize: 10.5, color: palette.mutedLight}}>{m.createdAt ? timeShort(m.createdAt) : ''}</span>
                                    {!m.isModerator && m.id && (
                                        <span style={{marginLeft: 'auto', display: 'flex', gap: 2}}>
                                            <Button view="flat" size="xs" onClick={() => live.pinMessage(id, m.id)}><Button.Icon><Pin/></Button.Icon></Button>
                                            <Button view="flat" size="xs" onClick={() => live.deleteMessage(id, m.id)}><Button.Icon><TrashBin/></Button.Icon></Button>
                                            <Button view="flat-danger" size="xs" onClick={() => m.userId && live.blockUser(id, m.userId, 'moderator')}><Button.Icon><Ban/></Button.Icon></Button>
                                        </span>
                                    )}
                                </div>
                                <div style={{fontSize: 13.5, color: palette.ink}}>{m.text}</div>
                            </div>
                        ))}
                        <div ref={chatEndRef}/>
                    </div>
                    <div style={{padding: 12, borderTop: '1px solid #f1f5f9'}}>
                        <label style={{display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, fontSize: 12, color: palette.muted, cursor: 'pointer'}}>
                            <input type="checkbox" checked={announceMode} onChange={(e) => setAnnounceMode(e.target.checked)}/>
                            E'lon sifatida yuborish
                        </label>
                        <div style={{display: 'flex', gap: 8}}>
                            <TextInput size="l" value={chatText} onUpdate={setChatText}
                                       placeholder="Moderator sifatida javob yozish…"
                                       onKeyDown={(e) => e.key === 'Enter' && sendChat()}/>
                            <Button view="action" size="l" onClick={sendChat}>Yuborish</Button>
                        </div>
                    </div>
                </div>

                {/* O'NG — statistika */}
                <div style={{display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto'}}>
                    <Card title="Tomoshabinlar">
                        <StatRow label="Real onlayn" value={formatNumber(real)} color={palette.emerald}/>
                        <StatRow label="Qo'shimcha" value={formatNumber(extraN)}/>
                        <div style={{background: palette.indigoLight, borderRadius: 10, padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6}}>
                            <span style={{fontSize: 12.5, color: palette.indigo, fontWeight: 600}}>Jami ko‘rinadi</span>
                            <span style={{fontSize: 18, fontWeight: 800, color: palette.indigo}}>{formatNumber(total)}</span>
                        </div>
                    </Card>
                    <Card title="Konversiya">
                        <StatRow label="CTA bosilgan" value={formatNumber(stats?.ctaClicks ?? 0)}/>
                        <StatRow label="Leadlar" value={formatNumber(stats?.leads ?? 0)} color={palette.amber}/>
                        <StatRow label="Chat xabarlari" value={formatNumber(stats?.messages ?? 0)}/>
                    </Card>
                </div>
            </div>
        </div>
    )
}

function StatRow({label, value, color}) {
    return (
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0'}}>
            <span style={{fontSize: 12.5, color: palette.muted}}>{label}</span>
            <span style={{fontSize: 15, fontWeight: 800, color: color ?? palette.ink}}>{value}</span>
        </div>
    )
}
