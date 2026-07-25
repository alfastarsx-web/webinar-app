import {useMemo, useState} from "react";
import {Spin, Table, TextInput} from "@gravity-ui/uikit";
import {palette} from "@/ui/constants.js";

// Ro'yxat qobig'i — sanoq + qidiruv sarlavhasi ustida oq kartochkadagi Gravity Table.
// ai.myteacher.uz DataTableCard bilan bir xil.
export default function DataTableCard({
                                          data = [],
                                          columns,
                                          isLoading,
                                          error,
                                          searchOf,
                                          searchPlaceholder = 'Qidirish...',
                                          emptyText = "Ro'yxat bo'sh",
                                          total,
                                          footer,
                                          onRowClick,
                                      }) {
    const [search, setSearch] = useState('')

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase()
        if (!q || !searchOf) return data
        return data.filter((item) => searchOf(item).toLowerCase().includes(q))
    }, [data, search, searchOf])

    return (
        <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12}}>
                <div style={{fontSize: 14, color: palette.muted, fontWeight: 600}}>
                    Jami: <span style={{color: palette.ink, fontWeight: 800}}>{total ?? data.length}</span>
                </div>
                {searchOf && (
                    <div style={{width: 280, maxWidth: '100%'}}>
                        <TextInput size="l" value={search} onUpdate={setSearch} placeholder={searchPlaceholder} hasClear/>
                    </div>
                )}
            </div>

            <div style={{
                background: '#fff', borderRadius: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', overflow: 'hidden',
            }}>
                {isLoading ? (
                    <div style={{padding: 64, display: 'flex', justifyContent: 'center'}}><Spin size="l"/></div>
                ) : error ? (
                    <div style={{padding: 48, textAlign: 'center', color: palette.rose, fontWeight: 600}}>
                        Ma'lumotlarni yuklab bo'lmadi
                    </div>
                ) : filtered.length === 0 ? (
                    <div style={{padding: 48, textAlign: 'center', color: palette.mutedLight, fontWeight: 600}}>
                        {search ? 'Hech narsa topilmadi' : emptyText}
                    </div>
                ) : (
                    <Table data={filtered} columns={columns} getRowId={(item) => item.id} width="max"
                           onRowClick={onRowClick}/>
                )}
            </div>

            {footer}
        </div>
    )
}
