import { useEffect, useState } from 'react'
import axios from 'axios'

interface Config {
  _id: string
  type: number
  label: string
  minBuyIn: number
  maxBuyIn: number
  minBet: number
  maxRaise: number
  maxPlayers: number
  isEnabled: boolean
}

export default function AdminRoomConfig() {
  const [configs, setConfigs] = useState<Config[]>([])
  const [editing, setEditing] = useState<Config | null>(null)
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')

  useEffect(() => {
    axios.get('/api/admin/room-configs').then(r => setConfigs(r.data))
  }, [])

  const handleSave = async () => {
    if (!editing) return
    setSaving(true)
    try {
      const res = await axios.put(`/api/admin/room-configs/${editing.type}`, editing)
      setConfigs(configs.map(c => c.type === editing.type ? res.data : c))
      setEditing(null)
      setSuccessMsg('保存成功')
      setTimeout(() => setSuccessMsg(''), 2000)
    } catch (e: any) {
      alert(e.response?.data?.message || '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const FIELD_LABELS: Record<string, string> = {
    label: '场次名称',
    minBuyIn: '最低带入（元）',
    maxBuyIn: '最高带入（元）',
    minBet: '底注/最小下注（元）',
    maxRaise: '最大加注上限（元）',
    maxPlayers: '最大人数',
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <h1 className="text-2xl font-bold text-gold">场次配置</h1>
        {successMsg && <span className="text-green-400 text-sm">{successMsg}</span>}
      </div>

      <div className="grid grid-cols-3 gap-4">
        {configs.map(cfg => (
          <div key={cfg.type} className={`panel p-4 ${!cfg.isEnabled ? 'opacity-60' : ''}`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-gold font-bold text-lg">{cfg.label}</span>
                <span className="text-white/40 text-xs ml-2">底注 ¥{cfg.minBet}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs ${cfg.isEnabled ? 'text-green-400' : 'text-red-400'}`}>
                  {cfg.isEnabled ? '开放' : '关闭'}
                </span>
                <button onClick={() => setEditing({ ...cfg })} className="btn-gold py-1 px-3 text-xs">
                  编辑
                </button>
              </div>
            </div>

            <div className="space-y-1.5 text-sm">
              {Object.entries(FIELD_LABELS).map(([key, label]) => (
                <div key={key} className="flex justify-between">
                  <span className="text-white/40">{label}</span>
                  <span className="text-white">{(cfg as any)[key]}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* 编辑弹窗 */}
      {editing && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="panel p-6 w-96">
            <h3 className="text-gold font-bold mb-4">编辑场次：{editing.label}</h3>
            <div className="space-y-3">
              {Object.entries(FIELD_LABELS).map(([key, label]) => (
                <div key={key}>
                  <label className="text-white/60 text-xs block mb-1">{label}</label>
                  <input
                    type={key === 'label' ? 'text' : 'number'}
                    value={(editing as any)[key]}
                    onChange={e => setEditing({ ...editing, [key]: key === 'label' ? e.target.value : Number(e.target.value) })}
                    className="w-full bg-black/40 border border-gold/30 rounded px-3 py-2 text-white focus:outline-none focus:border-gold"
                  />
                </div>
              ))}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isEnabled"
                  checked={editing.isEnabled}
                  onChange={e => setEditing({ ...editing, isEnabled: e.target.checked })}
                  className="w-4 h-4"
                />
                <label htmlFor="isEnabled" className="text-white/60 text-sm">场次开放</label>
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={handleSave} disabled={saving} className="btn-gold flex-1 py-2.5">
                {saving ? '保存中...' : '保存配置'}
              </button>
              <button onClick={() => setEditing(null)} className="btn-gray flex-1 py-2.5">
                取消
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
