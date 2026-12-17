import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const COST_COLORS = {
  1:'#8aa0a9',2:'#5fbf8d',3:'#64a9d8',4:'#b478db',5:'#e2b45b',7:'#ed6b70'
}

function readSaved(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}

function assetUrl(icon) {
  if (!icon) return ''
  return `${import.meta.env.BASE_URL}assets/set19/${icon.replace(/^icons\//, '')}`
}

function itemDisplayName(item) {
  return item?.id === 'DA_Component_Spatula' ? '金鏟鏟' : item?.name || ''
}

function byNameMap(units) {
  return new Map(units.map(unit => [unit.name, unit]))
}

function App() {
  const [view,setView] = useState('board')
  const [theme,setTheme] = useState(readSaved('duo-theme','dark'))
  const [database,setDatabase] = useState(null)
  const [loadError,setLoadError] = useState('')
  const [stats,setStats] = useState(null)
  const [comps,setComps] = useState([])
  const [roomCode,setRoomCode] = useState('')
  const [status,setStatus] = useState('等待建立連線')
  const [mine,setMine] = useState(() => readSaved('duo-needs',[]))
  const [theirs,setTheirs] = useState([])
  const [owned,setOwned] = useState(() => readSaved('duo-owned',{}))
  const [equipment,setEquipment] = useState(() => readSaved('duo-equipment',[]))
  const [augments,setAugments] = useState(() => readSaved('duo-augments',[]))
  const [favorites,setFavorites] = useState(() => readSaved('duo-favorites',[]))
  const peerRef = useRef(null)
  const connectionRef = useRef(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('duo-theme',JSON.stringify(theme))
  }, [theme])

  useEffect(() => {
    localStorage.setItem('duo-needs',JSON.stringify(mine))
  }, [mine])

  useEffect(() => {
    localStorage.setItem('duo-owned',JSON.stringify(owned))
  }, [owned])

  useEffect(() => {
    localStorage.setItem('duo-equipment',JSON.stringify(equipment))
  }, [equipment])

  useEffect(() => {
    localStorage.setItem('duo-augments',JSON.stringify(augments))
  }, [augments])

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}data/set19-tw.json`,{cache:'no-store'})
        if (!response.ok) throw new Error(`資料載入失敗（HTTP ${response.status}）`)
        const data = await response.json()
        const unitCount = data.units?.length || 0
        const itemCount = data.items?.length || 0
        const traitCount = data.traits?.length || 0
        if (unitCount !== 94) throw new Error(`英雄資料不完整：預期 94 位，目前只有 ${unitCount} 位`)
        if (itemCount < 147) throw new Error(`裝備資料不完整：預期至少 147 件，目前只有 ${itemCount} 件`)
        if (traitCount !== 47) throw new Error(`羈絆資料不完整：預期 47 項，目前只有 ${traitCount} 項`)
        setDatabase(data)
        setStats({units:unitCount,items:itemCount,traits:traitCount,recipes:data.items.filter(item => item.kind==='normal' && item.buildsFrom?.length===2).length})
        setLoadError('')
      } catch (error) {
        setDatabase(null)
        setStats(null)
        setLoadError(error.message)
      }
    }
    load()
  }, [])

  function bindConnection(connection) {
    connectionRef.current = connection
    connection.on('open', () => setStatus('雙人房間已連線'))
    connection.on('data', data => {
      if (data.type==='sync') {
        setTheirs(data.mine || [])
        if (Array.isArray(data.equipment)) setTheirs(current => current)
      }
    })
  }

  function makeCode(custom) {
    return (custom || Math.random().toString(36).replace(/[^a-z0-9]/gi,'').slice(0,5)).toUpperCase()
  }

  function createRoom() {
    const code = makeCode(roomCode.length===6 ? roomCode : '')
    setRoomCode(code)
    if (!window.Peer) { setStatus('無法載入 PeerJS'); return }
    peerRef.current?.destroy()
    peerRef.current = new window.Peer(`tft-duo-go-${code}`)
    peerRef.current.on('open', () => setStatus(`房間已建立：${code}`))
    peerRef.current.on('connection', bindConnection)
  }

  function joinRoom(codeOverride) {
    const code = makeCode(codeOverride || roomCode)
    setRoomCode(code)
    if (!window.Peer) { setStatus('無法載入 PeerJS'); return }
    peerRef.current?.destroy()
    peerRef.current = new window.Peer()
    peerRef.current.on('open', () => {
      bindConnection(peerRef.current.connect(`tft-duo-go-${code}`))
      setStatus(`正在加入：${code}`)
    })
  }

  useEffect(() => {
    const code = new URLSearchParams(location.search).get('room')
    if (code) {
      const normalized = code.toUpperCase().slice(0,6)
      setRoomCode(normalized)
      setTimeout(() => joinRoom(normalized),100)
    }
  }, [])

  useEffect(() => {
    if (connectionRef.current?.open) {
      connectionRef.current.send({type:'sync',mine,equipment,augments})
    }
  }, [mine,equipment,augments])

  async function copyInvite() {
    const url = `${location.origin}${location.pathname}?room=${encodeURIComponent(roomCode)}`
    try { await navigator.clipboard.writeText(url); setStatus('邀請連結已複製') }
    catch { setStatus('請手動複製目前網址') }
  }

  function toggleOwned(unit) {
    setOwned(current => {
      const next={...current}
      if (next[unit.name]) delete next[unit.name]
      else next[unit.name]={count:1,star:1}
      return next
    })
  }

  function setOwnedField(name,field,value) {
    setOwned(current => ({...current,[name]:{...current[name],[field]:value}}))
  }

  function toggleNeed(unit) {
    setMine(current => {
      if (current.some(item => item.name===unit.name)) return current.filter(item => item.name!==unit.name)
      return [...current,{name:unit.name,cost:unit.cost,count:1,star:1}]
    })
  }

  function setNeedField(name,field,value) {
    setMine(current => current.map(item => item.name===name ? {...item,[field]:value} : item))
  }

  function toggleValue(setter,value) {
    setter(current => current.includes(value) ? current.filter(item => item!==value) : [...current,value])
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setView('board')}>
          <span className="brand-mark">DT</span>
          <span><b>DUO TACTIC</b><small>雙人戰術工作台</small></span>
        </button>
        <nav>
          {[
            ['board','需求看板'],['heroes','英雄圖鑑'],['items','裝備圖鑑'],
            ['craft','合成表'],['traits','羈絆圖鑑'],['recommend','陣容推薦'],['rankings','熱門陣容']
          ].map(([id,label]) => (
            <button key={id} className={view===id?'active':''} onClick={() => setView(id)}>{label}</button>
          ))}
        </nav>
        <button className="icon-button" onClick={() => setTheme(theme==='dark'?'light':'dark')}>
          {theme==='dark'?'☀':'◐'}
        </button>
      </header>

      {loadError && (
        <div className="global-error"><b>資料載入錯誤：</b>{loadError}<span>目前不會顯示不完整英雄圖鑑。</span></div>
      )}

      {stats && <div className="data-ribbon">
        <span>Set 19</span><span>Patch 19.2</span><span>{stats.units} 英雄</span>
        <span>{stats.items} 裝備</span><span>{stats.recipes} 一般合成公式</span><span>{stats.traits} 羈絆</span>
      </div>}

      {view==='board' && database && (
        <BoardPanel database={database} roomCode={roomCode} setRoomCode={setRoomCode}
          createRoom={createRoom} joinRoom={joinRoom} copyInvite={copyInvite} status={status}
          mine={mine} theirs={theirs} toggleNeed={toggleNeed} setNeedField={setNeedField}
          setMine={setMine} />
      )}
      {view==='heroes' && database && (
        <HeroesPage database={database} owned={owned} toggleOwned={toggleOwned} setOwnedField={setOwnedField}
          setOwned={setOwned} />
      )}
      {view==='items' && database && <ItemsPage database={database} equipment={equipment} toggleValue={v => toggleValue(setEquipment,v)} />}
      {view==='craft' && database && <CraftPage database={database} />}
      {view==='traits' && database && (
        <TraitsPage database={database} owned={owned} toggleOwned={toggleOwned} setOwnedField={setOwnedField} />
      )}
      {view==='recommend' && database && (
        <RecommendPage database={database} owned={owned} setOwned={setOwned} setOwnedField={setOwnedField}
          equipment={equipment} setEquipment={setEquipment} augments={augments} setAugments={setAugments}
          comps={comps} setComps={setComps} favorites={favorites} setFavorites={setFavorites}
          toggleOwned={toggleOwned} setMine={setMine} />
      )}
      {view==='rankings' && database && (
        <RankingsPage comps={comps} setComps={setComps} favorites={favorites} />
      )}
    </div>
  )
}

function Panel({title,subtitle,children,actions}) {
  return <section className="panel">
    <div className="panel-heading"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>{actions}</div>
    {children}
  </section>
}

function BoardPanel({database,roomCode,setRoomCode,createRoom,joinRoom,copyInvite,status,mine,theirs,toggleNeed,setNeedField,setMine}) {
  const [search,setSearch]=useState('')
  const [cost,setCost]=useState('全部')
  const units=database.units.filter(unit =>
    (cost==='全部'||unit.cost===Number(cost)) &&
    (!search||unit.name.includes(search)||unit.nameEn?.toLowerCase().includes(search.toLowerCase())||unit.traitNames?.some(t=>t.includes(search)))
  )
  return <main className="workspace">
    <section className="room-strip">
      <div className="room-actions">
        <button className="primary" onClick={createRoom}>建立房間</button>
        <input value={roomCode} onChange={e=>setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6))} placeholder="房間代碼"/>
        <button onClick={()=>joinRoom()}>加入房間</button>
        <button onClick={copyInvite} disabled={!roomCode}>複製邀請</button>
      </div>
      <div className="status-line"><span className={status.includes('連線')?'pulse on':'pulse'}/>{status}</div>
    </section>
    <section className="board-grid">
      <Panel title="我需要" subtitle="點選英雄加入需求清單">
        <NeedList items={mine} setMine={setMine} setField={setNeedField}/>
      </Panel>
      <Panel title="隊友需求" subtitle="即時同步中的隊友清單">
        <NeedList items={theirs} readonly/>
      </Panel>
    </section>
    <section className="picker-panel">
      <Panel title="快速加入英雄" subtitle={`${units.length} 位符合條件`}>
        <SearchToolbar search={search} setSearch={setSearch} cost={cost} setCost={setCost}/>
        <HeroGrid units={units} selectedNames={mine.map(item=>item.name)} onClick={toggleNeed}/>
      </Panel>
    </section>
  </main>
}

function SearchToolbar({search,setSearch,cost,setCost,trait,traits,setTrait}) {
  return <div className="toolbar">
    <input className="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="搜尋英雄、羈絆或英文名稱"/>
    <select value={cost} onChange={e=>setCost(e.target.value)}>
      <option>全部</option>{[1,2,3,4,5,7].map(n=><option value={n} key={n}>{n} 費</option>)}
    </select>
    {traits && <select value={trait} onChange={e=>setTrait(e.target.value)}>
      <option>全部羈絆</option>{traits.map(name=><option key={name}>{name}</option>)}
    </select>}
  </div>
}

function NeedList({items,setMine,setField,readonly=false}) {
  if (!items.length) return <div className="empty-state">{readonly?'等待隊友同步需求':'目前沒有待補英雄'}</div>
  return <div className="need-list">
    {items.map(item => <div className="need-row" key={item.name}>
      <span className="cost-dot" style={{background:COST_COLORS[item.cost]||'#99a9a5'}}/>
      <b>{item.name}</b>
      {readonly ? <span className="need-meta">×{item.count||1}｜{item.star||1} 星</span> : <>
        <select value={item.count||1} onChange={e=>setField(item.name,'count',Number(e.target.value))}>
          {[1,2,3,4,5,6,7,8,9].map(n=><option value={n} key={n}>×{n}</option>)}
        </select>
        <select value={item.star||1} onChange={e=>setField(item.name,'star',Number(e.target.value))}>
          {[1,2,3].map(n=><option value={n} key={n}>{n} 星</option>)}
        </select>
        <button onClick={()=>setMine(current=>current.filter(x=>x.name!==item.name))}>移除</button>
      </>}
    </div>)}
  </div>
}

function HeroGrid({units,selectedNames=[],owned={},onClick,compact=false}) {
  return <div className={compact?'hero-grid compact':'hero-grid'}>
    {units.map(unit => {
      const selected = selectedNames.includes(unit.name) || !!owned[unit.name]
      return <button key={unit.id} className={`hero-card cost-${unit.cost}${selected?' selected':''}`}
        onClick={()=>onClick(unit)} title={`${unit.traitNames?.join('、')||''}${unit.ability?.name?'｜'+unit.ability.name:''}`}>
        {unit.icon && <img src={assetUrl(unit.icon)} alt={unit.name} loading="lazy"/>}
        <b>{unit.name}</b><small>{unit.cost} 費</small>
      </button>
    })}
  </div>
}

function HeroesPage({database,owned,toggleOwned,setOwnedField,setOwned}) {
  const [search,setSearch]=useState('')
  const [cost,setCost]=useState('全部')
  const [trait,setTrait]=useState('全部羈絆')
  const [mode,setMode]=useState('all')
  const traits=[...new Set(database.units.flatMap(unit=>unit.traitNames||[]))].sort((a,b)=>a.localeCompare(b,'zh-Hant'))
  const units=database.units.filter(unit =>
    (cost==='全部'||unit.cost===Number(cost)) &&
    (trait==='全部羈絆'||unit.traitNames?.includes(trait)) &&
    (!search||unit.name.includes(search)||unit.nameEn?.toLowerCase().includes(search.toLowerCase())||unit.traitNames?.some(t=>t.includes(search))) &&
    (mode==='all'||!!owned[unit.name])
  ).sort((a,b)=>a.cost-b.cost||a.name.localeCompare(b.name,'zh-Hant'))
  return <main className="workspace">
    <div className="page-heading">
      <div><h1>英雄圖鑑</h1><p>Set 19 共 {database.units.length} 位英雄｜資料來源：本地完整快取</p></div>
      <div className="segmented">
        <button className={mode==='all'?'active':''} onClick={()=>setMode('all')}>全部英雄</button>
        <button className={mode==='owned'?'active':''} onClick={()=>setMode('owned')}>已選英雄</button>
      </div>
    </div>
    <Panel title="英雄篩選" subtitle={`目前顯示 ${units.length} 位`}>
      <SearchToolbar search={search} setSearch={setSearch} cost={cost} setCost={setCost}
        trait={trait} traits={traits} setTrait={setTrait}/>
      <button className="clear-button" onClick={()=>setOwned({})}>清空全部英雄</button>
      <div className="hero-directory">
        {units.map(unit => <article className={`unit-card cost-border-${unit.cost}${owned[unit.name]?' owned':''}`} key={unit.id}>
          <button className="unit-select" onClick={()=>toggleOwned(unit)}>
            {unit.icon&&<img src={assetUrl(unit.icon)} alt={unit.name}/>}
            <div><h3>{unit.name}</h3><span>{unit.cost} 費</span></div>
          </button>
          <div className="unit-tags">{unit.traitNames?.map(name=><span key={name}>{name}</span>)}</div>
          <div className="unit-role">{unit.role||'定位未標示'}｜{unit.laneLabel||'站位未標示'}</div>
          {unit.ability&&<div className="ability"><b>{unit.ability.name}</b><p>{unit.ability.text}</p></div>}
          {owned[unit.name]&&<div className="owned-controls">
            <select value={owned[unit.name].count} onChange={e=>setOwnedField(unit.name,'count',Number(e.target.value))}>
              {[1,2,3,4,5,6,7,8,9].map(n=><option value={n} key={n}>數量 {n}</option>)}
            </select>
            <select value={owned[unit.name].star} onChange={e=>setOwnedField(unit.name,'star',Number(e.target.value))}>
              {[1,2,3].map(n=><option value={n} key={n}>{n} 星</option>)}
            </select>
          </div>}
        </article>)}
      </div>
    </Panel>
  </main>
}

function TraitsPage({database,owned,toggleOwned,setOwnedField}) {
  const [selected,setSelected]=useState([])
  const [matchMode,setMatchMode]=useState('all')
  const [cost,setCost]=useState('全部')
  const [detail,setDetail]=useState(null)

  const unitMap=new Map(database.units.map(unit=>[unit.id,unit]))
  const sortedTraits=[...database.traits].sort((a,b)=>a.name.localeCompare(b.name,'zh-Hant'))

  function toggleTrait(trait) {
    setSelected(current=>current.includes(trait.id)
      ? current.filter(id=>id!==trait.id)
      : [...current,trait.id])
  }

  const selectedIds=new Set(selected)
  const matchingUnits=database.units.filter(unit=>{
    if (cost!=='全部' && unit.cost!==Number(cost)) return false
    if (!selectedIds.size) return true
    const unitTraits=new Set(unit.traitNames||[])
    const selectedNames=sortedTraits.filter(trait=>selectedIds.has(trait.id)).map(trait=>trait.name)
    if (matchMode==='all') return selectedNames.every(name=>unitTraits.has(name))
    return selectedNames.some(name=>unitTraits.has(name))
  }).sort((a,b)=>a.cost-b.cost||a.name.localeCompare(b.name,'zh-Hant'))

  return <main className="workspace">
    <div className="page-heading">
      <div><h1>羈絆圖鑑</h1><p>Set 19 共 {database.traits.length} 個羈絆｜已載入 {matchingUnits.length} 位符合英雄</p></div>
      <div className="segmented">
        <button className={matchMode==='all'?'active':''} onClick={()=>setMatchMode('all')}>符合全部羈絆</button>
        <button className={matchMode==='any'?'active':''} onClick={()=>setMatchMode('any')}>符合任一羈絆</button>
      </div>
    </div>

    <Panel title="選擇羈絆" subtitle={selectedIds.size ? `已選取 ${selectedIds.size} 個` : '點擊卡片即可篩選'}>
      <div className="trait-toolbar">
        <button className={!selectedIds.size?'trait-card all-traits selected':'trait-card all-traits'} onClick={()=>setSelected([])}>
          <span className="trait-all-mark">ALL</span>
          <b>全部羈絆</b>
          <small>{database.units.length} 英雄</small>
        </button>
        <select value={cost} onChange={e=>setCost(e.target.value)} aria-label="依英雄費用篩選">
          <option value="全部">全部費用</option>
          {[1,2,3,4,5,7].map(costValue=><option value={costValue} key={costValue}>{costValue} 費</option>)}
        </select>
      </div>
      <div className="trait-grid">
        {sortedTraits.map(trait=>{
          const champions=(trait.champions||[]).map(id=>unitMap.get(id)).filter(Boolean)
          const isSelected=selectedIds.has(trait.id)
          return <button
            key={trait.id}
            className={isSelected?'trait-card selected':'trait-card'}
            onClick={()=>toggleTrait(trait)}
            aria-pressed={isSelected}
          >
            {trait.icon&&<img src={assetUrl(trait.icon)} alt={trait.name}/>}
            <span>
              <b>{trait.name}</b>
              <small>{trait.type==='origin'?'起源':trait.type==='class'?'職業':'羈絆'}｜{champions.length} 英雄</small>
            </span>
            {isSelected&&<strong className="trait-check">✓</strong>}
          </button>
        })}
      </div>
    </Panel>

    <section className="trait-results">
      <div className="result-heading">
        <h2>{selectedIds.size ? '符合條件英雄' : '全部英雄'}</h2>
        <b>{matchingUnits.length} 位</b>
      </div>
      {matchingUnits.length===0?<div className="empty-state">沒有英雄符合目前的羈絆組合</div>:(
        <div className="trait-unit-grid">
          {matchingUnits.map(unit=>(
            <article className={owned[unit.name]?'trait-unit-card owned':'trait-unit-card'} key={unit.id}>
              <button className="trait-unit-select" onClick={()=>setDetail(unit)}>
                {unit.icon&&<img src={assetUrl(unit.icon)} alt={unit.name}/>}
                <span className="unit-cost" style={{background:COST_COLORS[unit.cost]||'#99a9a5'}}>{unit.cost}</span>
                <div><h3>{unit.name}</h3><small>{unit.role||'定位未標示'}｜{unit.laneLabel||'站位未標示'}</small></div>
              </button>
              <div className="unit-tags">
                {(unit.traitNames||[]).map(name=><span key={name} className={selectedIds.size&&unit.traitNames?.includes(name)&&sortedTraits.find(trait=>trait.name===name&&selectedIds.has(trait.id))?'active-trait':''}>{name}</span>)}
              </div>
              {owned[unit.name]?(
                <div className="owned-controls">
                  <select value={owned[unit.name].count} onChange={e=>setOwnedField(unit.name,'count',Number(e.target.value))}>
                    {[1,2,3,4,5,6,7,8,9].map(n=><option value={n} key={n}>數量 {n}</option>)}
                  </select>
                  <select value={owned[unit.name].star} onChange={e=>setOwnedField(unit.name,'star',Number(e.target.value))}>
                    {[1,2,3].map(n=><option value={n} key={n}>{n} 星</option>)}
                  </select>
                  <button onClick={()=>toggleOwned(unit)}>移除</button>
                </div>
              ):<button className="owned-button" onClick={()=>toggleOwned(unit)}>加入目前擁有英雄</button>}
            </article>
          ))}
        </div>
      )}
    </section>

    {detail&&<div className="detail-backdrop" role="dialog" aria-modal="true" onClick={()=>setDetail(null)}>
      <article className="hero-detail" onClick={e=>e.stopPropagation()}>
        <button className="detail-close" onClick={()=>setDetail(null)}>×</button>
        <div className="detail-head">
          {detail.icon&&<img src={assetUrl(detail.icon)} alt={detail.name}/>}
          <div>
            <span className="unit-cost detail-cost" style={{background:COST_COLORS[detail.cost]||'#99a9a5'}}>{detail.cost} 費</span>
            <h2>{detail.name}</h2>
            <p>{detail.role||'定位未標示'}｜{detail.laneLabel||'站位未標示'}</p>
          </div>
        </div>
        <div className="unit-tags detail-traits">
          {(detail.traitNames||[]).map(name=><button key={name} onClick={()=>{setSelected(current=>{
            const trait=database.traits.find(item=>item.name===name)
            if (!trait) return current
            return current.includes(trait.id)?current:[...current,trait.id]
          });setDetail(null)}}>{name}</button>)}
        </div>
        {detail.ability&&<div className="ability detail-ability">
          <b>{detail.ability.name}</b>
          <p>{detail.ability.text}</p>
        </div>}
        <button className={owned[detail.name]?'detail-own owned':'detail-own'} onClick={()=>toggleOwned(detail)}>
          {owned[detail.name]?'從目前英雄移除':'加入目前擁有英雄'}
        </button>
      </article>
    </div>}
  </main>
}

function ItemsPage({database,equipment,toggleValue}) {
  const [search,setSearch]=useState('')
  const [kind,setKind]=useState('全部')
  const kinds=['全部','basic','normal','support','artifact','emblem','spatula','radiant','misc']
  const kindNames={basic:'基礎',normal:'一般成品',support:'輔助',artifact:'神器',emblem:'羈絆紋章',spatula:'金鏟鏟',radiant:'光明裝備',misc:'特殊'}
  const items=database.items.filter(item =>
    (kind==='全部'||item.kind===kind) &&
    (!search||item.name.includes(search)||item.id.toLowerCase().includes(search.toLowerCase())||item.text?.includes(search))
  )
  return <main className="workspace">
    <div className="page-heading"><div><h1>裝備圖鑑</h1><p>完整快取共 {database.items.length} 件｜特殊裝備另行分類</p></div></div>
    <Panel title="裝備篩選" subtitle={`目前顯示 ${items.length} 件`}>
      <div className="toolbar">
        <input className="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="搜尋裝備名稱、效果或識別碼"/>
        <select value={kind} onChange={e=>setKind(e.target.value)}>{kinds.map(k=><option value={k} key={k}>{k==='全部'?k:kindNames[k]}</option>)}</select>
      </div>
      <div className="item-directory">
        {items.map(item => <article className={equipment.includes(item.name)?'item-card selected':'item-card'} key={item.id}>
          <button className="item-select" onClick={()=>toggleValue(item.name)}>
            {item.icon&&<img src={assetUrl(item.icon)} alt={item.name}/>}
            <span><b>{item.name}</b><small>{kindNames[item.kind]||item.kind}</small></span>
          </button>
          <p>{item.text||'效果資料未提供'}</p>
        </article>)}
      </div>
    </Panel>
  </main>
}

function CraftPage({database}) {
  const [target,setTarget]=useState('')
  const [selected,setSelected]=useState([])
  const itemMap=new Map(database.items.map(item=>[item.id,item]))
  const baseItems=database.items.filter(item=>item.kind==='basic')
  const recipes=database.items.filter(item=>item.kind==='normal' && item.buildsFrom?.length===2)
  const specialRecipes=database.items.filter(item=>item.kind!=='normal' && item.buildsFrom?.length===2)
  const traitById=new Map(database.traits.map(trait=>[trait.id,trait]))
  const classEmblemRecipes=database.items.filter(item=>{
    const trait=traitById.get(item.trait)
    return item.kind==='emblem' && item.buildsFrom?.length===2 && trait?.type==='class'
  })
  const originEmblemRecipes=database.items.filter(item=>{
    const trait=traitById.get(item.trait)
    return item.kind==='emblem' && item.buildsFrom?.length===2 && trait?.type==='origin'
  })
  const targetItem=target ? database.items.find(item=>item.id===target) : null
  const normalBases=baseItems.filter(item=>['DA_Component_RecurveBow','DA_Component_TearOfTheGoddess','DA_Component_GiantsBelt','DA_Component_SparringGloves','DA_Component_NeedlesslyLargeRod','DA_Component_BFSword','DA_Component_NegatronCloak','DA_Component_ChainVest'].includes(item.id))
  const normalRecipes=new Map(recipes.map(item=>[item.buildsFrom.slice().sort().join('|'),item]))
  const reverse=targetItem?.buildsFrom?.map(id=>itemMap.get(id)).filter(Boolean)||[]

  function chooseBase(item) {
    setSelected(current=>{
      if (current.length===0) return [item.id]
      if (current.length===1) return current[0]===item.id ? [item.id,item.id] : [current[0],item.id]
      return [item.id]
    })
  }
  let formulaResult=null
  if (selected.length===2) formulaResult=normalRecipes.get(selected.slice().sort().join('|'))

  return <main className="workspace">
    <div className="page-heading"><div><h1>裝備合成表</h1><p>一般成品公式共 {recipes.length} 組；特殊／紋章另有分類，共 {specialRecipes.length} 組</p></div></div>
    <section className="craft-layout">
      <Panel title="正向合成" subtitle="選擇兩件基礎裝備">
        <div className="base-grid">
          {normalBases.map(item=><button key={item.id}
            className={selected.includes(item.id)?'base-item selected':'base-item'} onClick={()=>chooseBase(item)}>
            {item.icon&&<img src={assetUrl(item.icon)} alt={item.name}/>}<span>{item.name}</span>
          </button>)}
        </div>
        <div className="formula-result">
          {selected.length===2&&formulaResult ? <>
            {formulaResult.buildsFrom.map(id=>{const b=itemMap.get(id);return b&&<img key={id} src={assetUrl(b.icon)} alt={b.name}/>})}
            <span className="formula-arrow">=</span>
            {formulaResult.icon&&<img src={assetUrl(formulaResult.icon)} alt={formulaResult.name}/>}
            <b>{formulaResult.name}</b>
          </>:<span>選擇兩件基礎裝備查看成品</span>}
        </div>
      </Panel>
      <Panel title="反向查詢" subtitle="選擇成品裝備查看材料">
        <select className="target-select" value={target} onChange={e=>setTarget(e.target.value)}>
          <option value="">選擇成品裝備</option>
          {[...recipes,...classEmblemRecipes,...originEmblemRecipes].map(item=><option value={item.id} key={item.id}>{item.name}</option>)}
        </select>
        {targetItem&&<div className="reverse-result">
          {reverse.map(item=><div key={item.id}>{item.icon&&<img src={assetUrl(item.icon)} alt={itemDisplayName(item)}/>}<span>{itemDisplayName(item)}</span></div>)}
          <span className="formula-arrow">→</span>
          <div>{targetItem.icon&&<img src={assetUrl(targetItem.icon)} alt={targetItem.name}/>}<b>{targetItem.name}</b></div>
          <p>{targetItem.text||'效果資料未提供'}</p>
        </div>}
      </Panel>
    </section>
    <Panel title="完整一般合成公式" subtitle={`${normalRecipes.size} 組`}>
      <div className="recipe-grid">
        {[...normalRecipes.values()].map(item=>{
          const parts=item.buildsFrom.map(id=>itemMap.get(id)).filter(Boolean)
          return <button className="recipe-card" key={item.id} onClick={()=>setTarget(item.id)}>
            <div>{parts.map(p=>p&&<img key={p.id} src={assetUrl(p.icon)} alt={p.name}/>)}</div>
            <span>=</span>
            {item.icon&&<img src={assetUrl(item.icon)} alt={item.name}/>}
            <b>{item.name}</b>
          </button>
        })}
      </div>
    </Panel>
    <Panel title="職業徽章合成公式" subtitle={`Set 19 共 ${classEmblemRecipes.length} 種，可由平底鍋搭配一件基礎裝備合成`}>
      <div className="recipe-grid">
        {classEmblemRecipes.map(item=>{
          const parts=item.buildsFrom.map(id=>itemMap.get(id)).filter(Boolean)
          const trait=traitById.get(item.trait)
          return <button className="recipe-card class-emblem-recipe" key={item.id} onClick={()=>setTarget(item.id)}>
            <div>{parts.map(part=><img key={part.id} src={assetUrl(part.icon)} alt={itemDisplayName(part)} title={itemDisplayName(part)}/>)}</div>
            <span>=</span>
            {item.icon&&<img src={assetUrl(item.icon)} alt={item.name} title={item.name}/>}
            <b>{trait?.name || item.name.replace(/紋章$/,'')} 職業徽章</b>
          </button>
        })}
      </div>
    </Panel>
    <Panel title="起源徽章合成公式" subtitle={`Set 19 共 ${originEmblemRecipes.length} 種，可由金鏟鏟搭配一件基礎裝備合成`}>
      <div className="recipe-grid">
        {originEmblemRecipes.map(item=>{
          const parts=item.buildsFrom.map(id=>itemMap.get(id)).filter(Boolean)
          const trait=traitById.get(item.trait)
          return <button className="recipe-card" key={item.id} onClick={()=>setTarget(item.id)}>
            <div>{parts.map(part=><img key={part.id} src={assetUrl(part.icon)} alt={itemDisplayName(part)} title={itemDisplayName(part)}/>)}</div>
            <span>=</span>
            {item.icon&&<img src={assetUrl(item.icon)} alt={item.name} title={item.name}/>}
            <b>{trait?.name || item.name.replace(/紋章$/,'')} 起源徽章</b>
          </button>
        })}
      </div>
    </Panel>
  </main>
}

function RecommendPage({database,owned,setOwned,setOwnedField,equipment,setEquipment,augments,setAugments,comps,setComps,favorites,setFavorites,toggleOwned,setMine}) {
  const [search,setSearch]=useState('')
  const [cost,setCost]=useState('全部')
  const [mode,setMode]=useState('recommend')
  const [sort,setSort]=useState('overall')
  const [favoritesOnly,setFavoritesOnly]=useState(false)
  const importRef=useRef(null)
  const units=database.units.filter(unit =>
    (cost==='全部'||unit.cost===Number(cost)) &&
    (!search||unit.name.includes(search)||unit.nameEn?.toLowerCase().includes(search.toLowerCase())||unit.traitNames?.some(t=>t.includes(search)))
  )
  const baseAndCrafted=database.items.filter(item=>['basic','normal','support','emblem','spatula','artifact'].includes(item.kind))

  useEffect(()=>{
    try {
      const saved=JSON.parse(localStorage.getItem('duo-comps')||'[]')
      if (Array.isArray(saved)) setComps(saved)
    } catch {}
  },[])

  const results=useMemo(()=>comps.map(comp=>{
    const required=Array.isArray(comp.required)?comp.required:[]
    const ownedNames=Object.keys(owned)
    let heroScore=0
    required.forEach(name=>{
      if (owned[name]) heroScore+=(owned[name].star===3?15:owned[name].star===2?11:7)
    })
    heroScore=required.length?Math.min(100,Math.round(heroScore/required.length*12)):0
    const coreItems=Array.isArray(comp.items)?comp.items:[]
    const itemScore=coreItems.length?Math.round(coreItems.filter(name=>equipment.includes(name)).length/coreItems.length*100):0
    const compAugments=Array.isArray(comp.augments)?comp.augments:[]
    const augmentScore=compAugments.length?Math.round(compAugments.filter(name=>augments.includes(name)).length/compAugments.length*100):0
    const overall=Math.round(heroScore*.5+itemScore*.25+augmentScore*.25)
    return {...comp,required,coreItems,compAugments,heroScore,itemScore,augmentScore,overall}
  }).sort((a,b)=>{
    if(sort==='hero')return b.heroScore-a.heroScore
    if(sort==='item')return b.itemScore-a.itemScore
    if(sort==='augment')return b.augmentScore-a.augmentScore
    return b.overall-a.overall
  }).filter(comp=>!favoritesOnly||favorites.includes(comp.id)),[comps,owned,equipment,augments,sort,favoritesOnly,favorites])

  function importComps(file) {
    if (!file) return
    const reader=new FileReader()
    reader.onload=()=>{
      try {
        const parsed=JSON.parse(reader.result)
        const next=Array.isArray(parsed)?parsed:(Array.isArray(parsed.comps)?parsed.comps:null)
        if (!next) throw new Error()
        setComps(next)
        localStorage.setItem('duo-comps',JSON.stringify(next))
      } catch {
        alert('陣容資料格式無效：請匯入包含 comps 陣列或陣列本身的 JSON')
      }
    }
    reader.readAsText(file)
  }

  function shareMissing(comp) {
    const map=new Map(database.units.map(unit=>[unit.name,unit]))
    setMine(current=>{
      const next=[...current]
      comp.required.forEach(name=>{
        const unit=map.get(name)
        if (unit&&!next.some(item=>item.name===name)) next.push({name,cost:unit.cost,count:1,star:1})
      })
      return next
    })
  }

  return <main className="workspace recommend-layout">
    <aside className="recommend-input">
      <Panel title="目前持有英雄" subtitle="點選英雄並設定星級、數量">
        <SearchToolbar search={search} setSearch={setSearch} cost={cost} setCost={setCost}/>
        <HeroGrid units={units} owned={owned} compact onClick={toggleOwned}/>
        <div className="owned-list">
          {Object.entries(owned).map(([name,data])=><div className="owned-row" key={name}>
            <b>{name}</b>
            <select value={data.count} onChange={e=>setOwnedField(name,'count',Number(e.target.value))}>
              {[1,2,3,4,5,6,7,8,9].map(n=><option value={n} key={n}>數量 {n}</option>)}
            </select>
            <select value={data.star} onChange={e=>setOwnedField(name,'star',Number(e.target.value))}>
              {[1,2,3].map(n=><option value={n} key={n}>{n} 星</option>)}
            </select>
            <button onClick={()=>toggleOwned(database.units.find(unit=>unit.name===name))}>移除</button>
          </div>)}
        </div>
        <button className="clear-button" onClick={()=>setOwned({})}>清空全部英雄</button>
      </Panel>
      <Panel title="裝備與增幅" subtitle="點選目前持有物品">
        <h4>裝備</h4>
        <div className="chip-grid">
          {baseAndCrafted.map(item=><button key={item.id}
            className={equipment.includes(item.name)?'chip selected':'chip'}
            onClick={()=>toggleValue(setEquipment,item.name)}>{item.name}</button>)}
        </div>
        <h4>增幅裝置</h4>
        <div className="chip-grid">
          {['羈絆增幅','戰鬥符文','前排加固','後排火力','經濟魔法','高費加速','奧術增幅','殺戮者增幅'].map(name=>
            <button key={name} className={augments.includes(name)?'chip selected':'chip'}
              onClick={()=>toggleValue(setAugments,name)}>{name}</button>)}
        </div>
      </Panel>
    </aside>
    <section className="recommend-results">
      <div className="recommend-toolbar">
        <div className="segmented">
          <button className={mode==='recommend'?'active':''} onClick={()=>setMode('recommend')}>開始推薦</button>
          <button className={mode==='all'?'active':''} onClick={()=>setMode('all')}>瀏覽全部熱門陣容</button>
        </div>
        <select value={sort} onChange={e=>setSort(e.target.value)}>
          <option value="overall">綜合推薦度</option>
          <option value="hero">英雄符合度</option>
          <option value="item">裝備適配度</option>
          <option value="augment">增幅適配度</option>
        </select>
      </div>
      <div className="data-actions">
        <button onClick={()=>setFavoritesOnly(current=>!current)} className={favoritesOnly?'chip selected':'chip'}>★ 收藏篩選</button>
        <button className="chip" onClick={()=>importRef.current?.click()}>匯入陣容資料 JSON</button>
        <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={e=>importComps(e.target.files?.[0])}/>
      </div>
      {comps.length===0&&<div className="data-empty">
        尚未載入可信陣容統計資料。請匯入 OP.GG 或其他可驗證來源的陣容 JSON；目前不會自行編造勝率、平均名次或前四率。
      </div>}
      {comps.length>0&&<div className="composition-list">
        {(mode==='recommend'?results:results).map(comp=>{
          const ownedRequired=comp.required.filter(name=>owned[name])
          const missing=comp.required.filter(name=>!owned[name])
          const ownedItems=comp.coreItems.filter(name=>equipment.includes(name))
          const missingItems=comp.coreItems.filter(name=>!equipment.includes(name))
          return <article className="composition-card" key={comp.id||comp.name}>
            <div className="composition-head">
              <div><span className="demo-badge">陣容資料</span><h2>{comp.name}</h2></div>
              <strong className="score">{comp.overall}</strong>
            </div>
            <div className="trait-line">{(comp.traits||[]).map(name=><span key={name}>{name}</span>)}</div>
            <div className="comp-columns">
              <CompSection title="完整英雄" values={comp.required}/>
              <CompSection title="已持有" values={ownedRequired} empty="尚未登記"/>
              <CompSection title="尚缺英雄" values={missing} empty="目前齊全"/>
              <CompSection title="核心裝備" values={comp.coreItems}/>
            </div>
            <div className="tactical-grid">
              <Info title="核心輸出" value={comp.carry||'未標示'}/>
              <Info title="主要坦克" value={comp.tank||'未標示'}/>
              <Info title="建議裝備分配" value={(comp.itemAllocation||comp.coreItems||[]).join('、')||'未標示'}/>
              <Info title="推薦增幅" value={(comp.compAugments||[]).join('、')||'未標示'}/>
              <Info title="羈絆組成" value={(comp.traits||[]).join('、')||'未標示'}/>
              <Info title="站位與難度" value={`${comp.position||'未標示'}｜${comp.difficulty||'未標示'}`}/>
            </div>
            <div className="why-box">
              <b>推薦原因：</b>{ownedRequired.length?`目前已有 ${ownedRequired.join('、')}；`: '目前尚未登記核心英雄；'}
              {ownedItems.length?`已有核心裝備 ${ownedItems.join('、')}；`:'尚缺核心裝備；'}
              {(comp.compAugments||[]).filter(name=>augments.includes(name)).length?`增幅裝置已有重疊。`:'可再尋找相符增幅。'}
            </div>
            <div className="missing-line"><span>尚缺核心裝備：{missingItems.join('、')||'目前齊全'}</span></div>
            {(typeof comp.avgPlace==='number'||typeof comp.winRate==='number'||typeof comp.top4Rate==='number')&&
              <div className="verified-stats">
                {typeof comp.avgPlace==='number'&&<b>平均名次 {comp.avgPlace}</b>}
                {typeof comp.winRate==='number'&&<b>勝率 {comp.winRate}%</b>}
                {typeof comp.top4Rate==='number'&&<b>前四率 {comp.top4Rate}%</b>}
              </div>}
            {comp.source&&<div className="source-line">資料來源：{comp.source}｜版本：{comp.patch||'未標示'}｜更新：{comp.updated||'未標示'}</div>}
            <div className="score-row">
              <Metric label="英雄符合" value={comp.heroScore}/>
              <Metric label="裝備適配" value={comp.itemScore}/>
              <Metric label="增幅適配" value={comp.augmentScore}/>
            </div>
            <div className="card-actions">
              <button onClick={()=>setFavorites(current=>current.includes(comp.id||comp.name)?current.filter(id=>id!==(comp.id||comp.name)):[...current,comp.id||comp.name])}>
                {favorites.includes(comp.id||comp.name)?'★ 已收藏':'☆ 收藏'}
              </button>
              <button className="primary" onClick={()=>shareMissing(comp)}>加入缺少英雄到需求看板</button>
            </div>
          </article>
        })}
      </div>}
    </section>
  </main>
}

function RankingsPage({comps,setComps,favorites}) {
  const [sort,setSort]=useState('winRate')
  const [favoritesOnly,setFavoritesOnly]=useState(false)
  const ranked=comps
    .filter(comp=>typeof comp.winRate==='number'||typeof comp.avgPlace==='number'||typeof comp.top4Rate==='number')
    .filter(comp=>!favoritesOnly||favorites.includes(comp.id||comp.name))
    .sort((a,b)=>{
      if(sort==='avgPlace')return (a.avgPlace||99)-(b.avgPlace||99)
      if(sort==='top4')return (b.top4Rate||-1)-(a.top4Rate||-1)
      return (b.winRate||-1)-(a.winRate||-1)
    })
  return <main className="workspace">
    <div className="page-heading"><div><h1>熱門陣容排行榜</h1><p>只顯示含可信統計欄位的陣容；示範資料不會被列入排行</p></div></div>
    <div className="recommend-toolbar">
      <div className="segmented">
        <button className={!favoritesOnly?'active':''} onClick={()=>setFavoritesOnly(false)}>全部可驗證陣容</button>
        <button className={favoritesOnly?'active':''} onClick={()=>setFavoritesOnly(true)}>我的收藏</button>
      </div>
      <select value={sort} onChange={e=>setSort(e.target.value)}>
        <option value="winRate">勝率</option>
        <option value="avgPlace">平均名次</option>
        <option value="top4">前四率</option>
      </select>
    </div>
    {ranked.length===0?<div className="data-empty">目前沒有可信統計資料。請匯入附有來源、Patch、更新時間及統計欄位的陣容資料。</div>:
      <div className="ranking-list">{ranked.map((comp,index)=><article className="ranking-row" key={comp.id||comp.name}>
        <strong className="rank">#{index+1}</strong><div><h3>{comp.name}</h3><p>{(comp.traits||[]).join('、')}</p></div>
        <div className="rank-stats">
          {typeof comp.winRate==='number'&&<span>勝率 <b>{comp.winRate}%</b></span>}
          {typeof comp.avgPlace==='number'&&<span>平均名次 <b>{comp.avgPlace}</b></span>}
          {typeof comp.top4Rate==='number'&&<span>前四率 <b>{comp.top4Rate}%</b></span>}
        </div>
      </article>)}</div>}
  </main>
}

function Metric({label,value}) {
  return <div className="metric"><div className="metric-bar"><span style={{width:`${value}%`}}/></div><b>{value}%</b><small>{label}</small></div>
}

function Info({title,value}) {
  return <div className="info-block"><small>{title}</small><b>{value}</b></div>
}

createRoot(document.getElementById('root')).render(<App/>)
