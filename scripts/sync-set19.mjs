import fs from 'node:fs/promises'
import path from 'node:path'
import { Converter } from 'opencc-js'

const toTraditional = Converter({ from:'cn', to:'tw' })
const projectRoot = path.resolve(process.cwd())
const sourceArg = process.argv.find(arg => arg.startsWith('--source='))
const sourcePath = sourceArg
  ? sourceArg.slice('--source='.length)
  : path.join(projectRoot, 'public/data/set19-source.json')

const taiwanNamesPath = path.join(projectRoot, 'public/data/zh-tw-names.json')

async function main() {
  let raw
  try {
    raw = await fs.readFile(sourcePath, 'utf8')
  } catch (error) {
    throw new Error(`無法讀取 Set 19 資料來源：${sourcePath}（${error.message}）`)
  }

  const source = JSON.parse(raw)
  if (!source.units || !source.items || !source.traits) {
    throw new Error('Set 19 資料格式無效：缺少 units/items/traits')
  }

  const convertText = value => typeof value === 'string' ? toTraditional(value) : value
  const convertObject = value => {
    if (Array.isArray(value)) return value.map(convertObject)
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, convertObject(child)]))
    }
    return convertText(value)
  }

  const converted = convertObject(source)
  const taiwanNames = JSON.parse(await fs.readFile(taiwanNamesPath, 'utf8'))
  const heroNames = taiwanNames.heroes || {}
  const traitNames = taiwanNames.traits || {}
  const traitIdNames = taiwanNames.traitIds || {}

  for (const unit of converted.units) {
    if (heroNames[unit.nameEn]) unit.name = heroNames[unit.nameEn]
    if (Array.isArray(unit.traits)) {
      unit.traitNames = unit.traits.map(id => traitIdNames[id] || traitNames[unit.traitNames?.find(() => true)] || id)
    } else if (Array.isArray(unit.traitNames)) {
      unit.traitNames = unit.traitNames.map(name => traitNames[name] || name)
    }
  }
  for (const trait of converted.traits) {
    trait.name = traitIdNames[trait.id] || traitNames[trait.name] || trait.name
  }
  converted.meta = {
    ...converted.meta,
    locale:'zh_tw',
    targetPatch:'19.2',
    set:19,
    name:'棱彩遊樂園',
  }

  await fs.mkdir(path.join(projectRoot, 'public/data'), { recursive:true })
  await fs.writeFile(
    path.join(projectRoot, 'public/data/set19-tw.json'),
    JSON.stringify(converted, null, 2),
    'utf8'
  )

  const unitCount = converted.units.length
  const itemCount = converted.items.length
  const recipeCount = converted.items.filter(item =>
    item.kind === 'normal' &&
    Array.isArray(item.buildsFrom) &&
    item.buildsFrom.length === 2
  ).length

  if (unitCount < 90) throw new Error(`英雄完整性檢查失敗：只有 ${unitCount} 位英雄`)
  if (itemCount < 140) throw new Error(`裝備完整性檢查失敗：只有 ${itemCount} 件裝備`)
  if (recipeCount !== 36) throw new Error(`合成公式完整性檢查失敗：只有 ${recipeCount} 組成品公式`)

  console.log(JSON.stringify({
    patch:converted.meta.targetPatch,
    set:converted.meta.set,
    heroes:unitCount,
    traits:converted.traits.length,
    items:itemCount,
    recipes:recipeCount,
    source:converted.meta.source,
    fetched:converted.meta.fetched
  }, null, 2))
}

main().catch(error => {
  console.error(error.message)
  process.exit(1)
})
