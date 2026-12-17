import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const HEROES = [
  { name:'阿璃', cost:4, traits:['K/DA','編舞者'] },
  { name:'凱莎', cost:3, traits:['K/DA','炫技射手'] },
  { name:'妮可', cost:3, traits:['K/DA','不世之才'] },
  { name:'雷歐娜', cost:4, traits:['K/DA','保鑣'] },
  { name:'古拉格斯', cost:2, traits:['K/DA','重裝戰士'] },
  { name:'伊芙琳', cost:3, traits:['K/DA','叛徒'] },
  { name:'阿卡莉 TD', cost:5, traits:['True Damage','自由發揮'] },
  { name:'犽宿', cost:4, traits:['True Damage','殺戮者'] },
  { name:'姬亞娜', cost:2, traits:['True Damage','叛徒'] },
  { name:'艾克', cost:3, traits:['True Damage','重裝戰士'] },
  { name:'吶兒', cost:1, traits:['殺五社','炫技射手'] },
  { name:'凱爾', cost:4, traits:['殺五社','迅捷先鋒'] },
  { name:'卡特蓮娜', cost:1, traits:['古典樂','殺戮者'] },
  { name:'約瑞科', cost:4, traits:['殺五社','重裝戰士'] },
  { name:'歐拉夫', cost:1, traits:['殺五社','搖滾樂'] },
  { name:'賽特', cost:2, traits:['心鋼之聲','主唱'] },
  { name:'亞盧妮', cost:4, traits:['心鋼之聲','不世之才'] },
  { name:'犽凝', cost:4, traits:['心鋼之聲','殺戮者'] },
  { name:'伊澤瑞爾', cost:2, traits:['心鋼之聲','金曲製造機'] },
  { name:'卡桑帝', cost:3, traits:['心鋼之聲','保鑣'] },
  { name:'露璐', cost:2, traits:['超流行','編舞者'] },
  { name:'提摩', cost:5, traits:['超流行','熱潮製造者'] },
  { name:'姍娜', cost:3, traits:['True Damage','金曲製造機'] },
  { name:'崔絲塔娜', cost:2, traits:['超流行','金曲製造機'] },
  { name:'弗拉迪米爾', cost:5, traits:['古典樂','奧術大師'] },
  { name:'睿娜妲', cost:2, traits:['古典樂','編舞者'] },
  { name:'瑟雷西', cost:4, traits:['古典樂','主唱'] },
  { name:'煞蜜拉', cost:2, traits:['古典樂','叛徒'] }
]

const ITEMS = ['暴風之劍','反曲弓','巨型魔棒','女神之淚','鎖子甲','負極斗篷','巨人腰帶','格鬥手套']
const AUGMENTS = ['羈絆增幅','戰鬥符文','前排加固','後排火力','經濟魔法','高費加速','奧術增幅','殺戮者增幅']

const COMPS = [
  {
    id:'kda', name:'K/DA 能量線', traits:['K/DA','編舞者','保鑣'], core:['阿璃','凱莎','雷歐娜'],
    required:['阿璃','凱莎','妮可','雷歐娜','古拉格斯','伊芙琳','伊澤瑞爾'],
    carry:'阿璃、凱莎', tank:'雷歐娜、妮可', items:['巨人腰帶','鎖子甲','反曲弓'],
    augments:['羈絆增幅','戰鬥符文','前排加固'], level:'等級 8；找到核心後升 9',
    position:'阿璃與凱莎置中後排，雷歐娜與妮可守前排。', difficulty:'中等',
    note:'示範陣容'
  },
  {
    id:'td', name:'True Damage 巡航', traits:['True Damage','殺戮者','叛徒'], core:['阿卡莉 TD','犽宿','艾克'],
    required:['阿卡莉 TD','犽宿','姬亞娜','艾克','姍娜','凱能','慨影'],
    carry:'阿卡莉 TD、犽宿', tank:'艾克、卡蜜兒', items:['巨人腰帶','女神之淚','暴風之劍'],
    augments:['殺戮者增幅','戰鬥符文','後排火力'], level:'等級 8；高費成型後升 9',
    position:'阿卡莉與犽宿交錯後排，艾克貼近敵方主力。', difficulty:'中高',
    note:'示範陣容'
  },
  {
    id:'five', name:'殺五社火線', traits:['殺五社','迅捷先鋒','搖滾樂'], core:['吶兒','凱爾','約瑞科'],
    required:['吶兒','凱爾','約瑞科','歐拉夫','卡特蓮娜','維爾戈','魔鬥凱薩'],
    carry:'吶兒、凱爾', tank:'約瑞科、歐拉夫', items:['暴風之劍','反曲弓','鎖子甲'],
    augments:['羈絆增幅','戰鬥符文','前排加固'], level:'等級 8；補齊羈絆後升 9',
    position:'射手分散後排，重裝前排對角站位。', difficulty:'中等',
    note:'示範陣容'
  },
  {
    id:'classical', name:'古典樂控制塔', traits:['古典樂','編舞者','奧術大師'], core:['弗拉迪米爾','睿娜妲','瑟雷西'],
    required:['弗拉迪米爾','睿娜妲','瑟雷西','煞蜜拉','納瑟斯','燼','阿姆姆'],
    carry:'弗拉迪米爾、瑟雷西', tank:'瑟雷西、納瑟斯', items:['巨型魔棒','女神之淚','巨人腰帶'],
    augments:['奧術增幅','羈絆增幅','前排加固'], level:'等級 8；缺高費時補低費羈絆',
    position:'控制英雄靠前排角落，主力集中中央後排。', difficulty:'中高',
    note:'示範陣容'
  }
]

function readSaved(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}

function App() {
  const [view, setView] = useState('board')
  const [theme, setTheme] = useState(readSaved('duo-theme', 'dark'))
  const [roomCode, setRoomCode] = useState('')
  const [status, setStatus] = useState('等待建立連線')
  const [mine, setMine] = useState(() => readSaved('duo-needs', []))
  const [theirs, setTheirs] = useState([])
  const [owned, setOwned] = useState(() => readSaved('duo-owned', {}))
  const [equipment, setEquipment] = useState(() => readSaved('duo-equipment', []))
  const [augments, setAugments] = useState(() => readSaved('duo-augments', []))
  const [ownedSearch, setOwnedSearch] = useState('')
  const [costFilter, setCostFilter] = useState('全部')
  const [recommendMode, setRecommendMode] = useState('recommend')
  const [sortBy, setSortBy] = useState('overall')
  const [favorites, setFavorites] = useState(() => readSaved('duo-favorites', []))
  const peerRef = useRef(null)
  const connectionRef = useRef(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('duo-theme', JSON.stringify(theme))
  }, [theme])

  useEffect(() => { localStorage.setItem('duo-needs', JSON.stringify(mine)) }, [mine])
  useEffect(() => { localStorage.setItem('duo-owned', JSON.stringify(owned)) }, [owned])
  useEffect(() => { localStorage.setItem('duo-equipment', JSON.stringify(equipment)) }, [equipment])
  useEffect(() => { localStorage.setItem('duo-augments', JSON.stringify(augments)) }, [augments])

  function sendSync() {
    if (connectionRef.current?.open) {
      connectionRef.current.send({ type:'sync', mine, equipment, augments })
    }
  }

  useEffect(sendSync, [mine, equipment, augments])

  function bindConnection(connection) {
    connectionRef.current = connection
    connection.on('open', () => setStatus('雙人房間已連線'))
    connection.on('data', data => {
      if (data.type === 'sync') setTheirs(data.mine || [])
    })
  }

  function makeCode(custom) {
    return (custom || Math.random().toString(36).replace(/[^a-z0-9]/g,'').slice(0,5)).toUpperCase()
  }

  function createRoom() {
    const code = makeCode(roomCode.length === 6 ? roomCode : '')
    setRoomCode(code)
    const Peer = window.Peer
    if (!Peer) { setStatus('無法載入 PeerJS'); return }
    peerRef.current?.destroy()
    peerRef.current = new Peer(`duo-tactical-${code}`)
    peerRef.current.on('open', () => setStatus(`房間已建立：${code}`))
    peerRef.current.on('connection', bindConnection)
  }

  function joinRoom(codeOverride) {
    const code = makeCode(codeOverride || roomCode)
    setRoomCode(code)
    const Peer = window.Peer
    if (!Peer) { setStatus('無法載入 PeerJS'); return }
    peerRef.current?.destroy()
    peerRef.current = new Peer()
    peerRef.current.on('open', () => {
      const connection = peerRef.current.connect(`duo-tactical-${code}`)
      bindConnection(connection)
      setStatus(`正在加入：${code}`)
    })
  }

  async function copyInvite() {
    const url = `${location.origin}${location.pathname}?room=${encodeURIComponent(roomCode)}`
    await navigator.clipboard?.writeText(url)
    setStatus('邀請連結已複製')
  }

  useEffect(() => {
    const code = new URLSearchParams(location.search).get('room')
    if (code) { const normalized=code.toUpperCase().slice(0,6); setRoomCode(normalized); setTimeout(() => joinRoom(normalized), 100) }
  }, [])

  function toggleNeed(hero) {
    setMine(current => {
      const found = current.find(item => item.name === hero.name)
      if (found) return current.filter(item => item.name !== hero.name)
      return [...current, { name:hero.name, cost:hero.cost, count:1, star:1 }]
    })
  }

  function setNeedField(name, field, value) {
    setMine(current => current.map(item => item.name === name ? { ...item, [field]:value } : item))
  }

  function toggleOwned(hero) {
    setOwned(current => {
      const next = { ...current }
      if (next[hero.name]) delete next[hero.name]
      else next[hero.name] = { count:1, star:1 }
      return next
    })
  }

  function setOwnedField(name, field, value) {
    setOwned(current => ({ ...current, [name]:{ ...current[name], [field]:value } }))
  }

  function toggleArray(setter, value) {
    setter(current => current.includes(value) ? current.filter(item => item !== value) : [...current, value])
  }

  const scores = useMemo(() => COMPS.map(comp => {
    const ownedNames = Object.keys(owned)
    let heroScore = 0
    comp.required.forEach(name => {
      if (ownedNames.includes(name)) {
        const star = owned[name]?.star || 1
        heroScore += star === 3 ? 15 : star === 2 ? 11 : 7
      }
    })
    heroScore = Math.min(100, Math.round(heroScore / comp.required.length * 12))
    let itemScore = comp.items.filter(item => equipment.includes(item)).length / comp.items.length
    itemScore = Math.round(itemScore * 100)
    let augScore = comp.augments.filter(item => augments.includes(item)).length / comp.augments.length
    augScore = Math.round(augScore * 100)
    const overall = Math.round(heroScore * 0.5 + itemScore * 0.25 + augScore * 0.25)
    return { ...comp, heroScore, itemScore, augScore, overall }
  }).sort((a,b) => {
    if (sortBy === 'hero') return b.heroScore-a.heroScore
    if (sortBy === 'item') return b.itemScore-a.itemScore
    if (sortBy === 'augment') return b.augScore-a.augScore
    return b.overall-a.overall
  }), [owned, equipment, augments, sortBy])

  const visibleHeroes = HEROES.filter(hero =>
    (costFilter === '全部' || hero.cost === Number(costFilter)) &&
    (!ownedSearch || hero.name.includes(ownedSearch) || hero.traits.some(t => t.includes(ownedSearch)))
  )

  function shareMissing(comp) {
    const missing = comp.required.filter(name => !owned[name])
    setMine(current => {
      const next = [...current]
      missing.forEach(name => {
        const hero = HEROES.find(item => item.name === name)
        if (hero && !next.some(item => item.name === name)) next.push({ name, cost:hero.cost, count:1, star:1 })
      })
      return next
    })
    setView('board')
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setView('board')}>
          <span className="brand-mark">DT</span>
          <span><b>DUO TACTIC</b><small>雙人戰術工作台</small></span>
        </button>
        <nav>
          <button className={view === 'board' ? 'active' : ''} onClick={() => setView('board')}>需求看板</button>
          <button className={view === 'recommend' ? 'active' : ''} onClick={() => setView('recommend')}>陣容推薦</button>
        </nav>
        <button className="icon-button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? '☀' : '◐'}
        </button>
      </header>

      {view === 'board' ? (
        <main className="workspace">
          <section className="room-strip">
            <div className="room-actions">
              <button className="primary" onClick={createRoom}>建立房間</button>
              <input value={roomCode} onChange={e => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6))} placeholder="房間代碼" />
              <button onClick={joinRoom}>加入房間</button>
              <button onClick={copyInvite} disabled={!roomCode}>複製邀請</button>
            </div>
            <div className="status-line"><span className={status.includes('連線') ? 'pulse on' : 'pulse'} />{status}</div>
          </section>

          <section className="board-grid">
            <Panel title="我需要" subtitle="在對局中優先補齊的英雄與裝備">
              <NeedList items={mine} onRemove={name => setMine(items => items.filter(item => item.name !== name))} onField={setNeedField} />
            </Panel>
            <Panel title="隊友需求" subtitle="即時同步中的隊友清單">
              <NeedList items={theirs} readonly />
            </Panel>
          </section>

          <section className="picker-panel">
            <Panel title="快速加入英雄" subtitle="點選英雄加入需求；再次點選可取消">
              <div className="toolbar">
                <input className="search" value={ownedSearch} onChange={e => setOwnedSearch(e.target.value)} placeholder="搜尋英雄或羈絆" />
                <select value={costFilter} onChange={e => setCostFilter(e.target.value)}>
                  <option>全部</option><option value="1">1費</option><option value="2">2費</option><option value="3">3費</option><option value="4">4費</option><option value="5">5費</option>
                </select>
              </div>
              <div className="hero-grid">
                {visibleHeroes.map(hero => {
                  const selected = mine.some(item => item.name === hero.name)
                  return <button key={hero.name} className={`hero-card cost-${hero.cost}${selected ? ' selected' : ''}`} onClick={() => toggleNeed(hero)}>
                    <span className="hero-avatar">{hero.name.slice(0,1)}</span>
                    <b>{hero.name}</b><small>{hero.cost} 費</small>
                  </button>
                })}
              </div>
            </Panel>
          </section>
        </main>
      ) : (
        <main className="workspace recommend-workspace">
          <aside className="recommend-input">
            <Panel title="目前持有英雄" subtitle="點選英雄、設定數量與星級">
              <div className="toolbar">
                <input className="search" value={ownedSearch} onChange={e => setOwnedSearch(e.target.value)} placeholder="搜尋英雄" />
                <select value={costFilter} onChange={e => setCostFilter(e.target.value)}>
                  <option>全部</option><option value="1">1費</option><option value="2">2費</option><option value="3">3費</option><option value="4">4費</option><option value="5">5費</option>
                </select>
              </div>
              <div className="hero-grid compact">
                {visibleHeroes.map(hero => (
                  <button key={hero.name} className={`hero-card cost-${hero.cost}${owned[hero.name] ? ' selected' : ''}`} onClick={() => toggleOwned(hero)}>
                    <span className="hero-avatar">{hero.name.slice(0,1)}</span><b>{hero.name}</b><small>{hero.cost} 費</small>
                  </button>
                ))}
              </div>
              <div className="owned-list">
                {Object.entries(owned).map(([name,data]) => (
                  <div className="owned-row" key={name}>
                    <b>{name}</b>
                    <select value={data.count} onChange={e => setOwnedField(name,'count',Number(e.target.value))}>
                      {[1,2,3,4,5,6,7,8,9].map(n => <option value={n} key={n}>數量 {n}</option>)}
                    </select>
                    <select value={data.star} onChange={e => setOwnedField(name,'star',Number(e.target.value))}>
                      {[1,2,3].map(n => <option value={n} key={n}>{n} 星</option>)}
                    </select>
                    <button onClick={() => toggleOwned(HEROES.find(hero => hero.name === name))}>移除</button>
                  </div>
                ))}
              </div>
              <button className="clear-button" onClick={() => setOwned({})}>清空全部英雄</button>
            </Panel>

            <Panel title="裝備與增幅" subtitle="記錄目前持有的物品">
              <h4>裝備</h4>
              <div className="chip-grid">
                {ITEMS.map(item => <button key={item} className={equipment.includes(item) ? 'chip selected' : 'chip'} onClick={() => toggleArray(setEquipment,item)}>{item}</button>)}
              </div>
              <h4>增幅裝置</h4>
              <div className="chip-grid">
                {AUGMENTS.map(item => <button key={item} className={augments.includes(item) ? 'chip selected' : 'chip'} onClick={() => toggleArray(setAugments,item)}>{item}</button>)}
              </div>
            </Panel>
          </aside>

          <section className="recommend-results">
            <div className="recommend-toolbar">
              <div className="segmented">
                <button className={recommendMode === 'recommend' ? 'active' : ''} onClick={() => setRecommendMode('recommend')}>開始推薦</button>
                <button className={recommendMode === 'all' ? 'active' : ''} onClick={() => setRecommendMode('all')}>瀏覽熱門陣容</button>
              </div>
              <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
                <option value="overall">綜合推薦度</option>
                <option value="hero">英雄符合度</option>
                <option value="item">裝備適配度</option>
                <option value="augment">增幅適配度</option>
              </select>
            </div>
            {recommendMode === 'all' && <p className="data-note">示範陣容：尚未核對即時排行；未顯示任何未驗證的勝率或名次數據。</p>}
            <div className="composition-list">
              {(recommendMode === 'recommend' ? scores.filter(comp => Object.keys(owned).length === 0 || comp.overall > 20) : scores).map(comp => (
                <article className="composition-card" key={comp.id}>
                  <div className="composition-head">
                    <div><span className="demo-badge">示範資料</span><h2>{comp.name}</h2></div>
                    <strong className="score">{comp.overall}</strong>
                  </div>
                  <div className="trait-line">{comp.traits.map(trait => <span key={trait}>{trait}</span>)}</div>
                  <div className="comp-columns">
                    <CompSection title="核心英雄" values={comp.core} />
                    <CompSection title="完整組成" values={comp.required} />
                    <CompSection title="已持有" values={comp.required.filter(name => owned[name])} empty="尚未登記" />
                    <CompSection title="尚缺英雄" values={comp.required.filter(name => !owned[name])} empty="目前齊全" />
                  </div>
                  <div className="tactical-grid">
                    <Info title="核心輸出" value={comp.carry} />
                    <Info title="主要坦克" value={comp.tank} />
                    <Info title="裝備分配" value={comp.items.join('、')} />
                    <Info title="推薦增幅" value={comp.augments.join('、')} />
                    <Info title="建議站位" value={comp.position} />
                    <Info title="難度與等級" value={`${comp.difficulty}｜${comp.level}`} />
                  </div>
                  <div className="score-row">
                    <Metric label="英雄符合" value={comp.heroScore} />
                    <Metric label="裝備適配" value={comp.itemScore} />
                    <Metric label="增幅適配" value={comp.augScore} />
                  </div>
                  <div className="card-actions">
                    <button onClick={() => setFavorites(current => current.includes(comp.id) ? current.filter(id => id !== comp.id) : [...current, comp.id])}>
                      {favorites.includes(comp.id) ? '★ 已收藏' : '☆ 收藏'}
                    </button>
                    <button className="primary" onClick={() => shareMissing(comp)}>加入缺少英雄到需求看板</button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </main>
      )}
    </div>
  )
}

function Panel({ title, subtitle, children }) {
  return <section className="panel"><div className="panel-heading"><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{children}</section>
}

function NeedList({ items, onRemove, onField, readonly=false }) {
  if (!items.length) return <div className="empty-state">{readonly ? '等待隊友同步需求' : '目前沒有待補英雄'}</div>
  return <div className="need-list">{items.map(item => (
    <div className="need-row" key={item.name}>
      <span className={`cost-dot cost-${item.cost}`} />
      <b>{item.name}</b>
      {!readonly ? (
        <>
          <select value={item.count || 1} onChange={e => onField(item.name,'count',Number(e.target.value))}>{[1,2,3,4,5,6,7,8,9].map(n => <option value={n} key={n}>×{n}</option>)}</select>
          <select value={item.star || 1} onChange={e => onField(item.name,'star',Number(e.target.value))}>{[1,2,3].map(n => <option value={n} key={n}>{n} 星</option>)}</select>
          <button onClick={() => onRemove(item.name)}>移除</button>
        </>
      ) : <span className="need-meta">×{item.count || 1}｜{item.star || 1} 星</span>}
    </div>
  ))}</div>
}

function CompSection({ title, values, empty='無' }) {
  return <div className="comp-section"><h4>{title}</h4><div>{values.length ? values.map(value => <span className="value-pill" key={value}>{value}</span>) : <span className="muted">{empty}</span>}</div></div>
}

function Info({ title, value }) {
  return <div className="info-block"><small>{title}</small><b>{value}</b></div>
}

function Metric({ label, value }) {
  return <div className="metric"><div className="metric-bar"><span style={{ width:`${value}%` }} /></div><b>{value}%</b><small>{label}</small></div>
}

createRoot(document.getElementById('root')).render(<App />)
