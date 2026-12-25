import { useRef, useState } from 'react'
import { Image, Text, View } from '@tarojs/components'
import Taro, { useLoad, useShareAppMessage } from '@tarojs/taro'
import { Button } from '@open-dy/vibecoding-sdk-taro/ui/button'
import { CustomNavSpace } from '@/components/custom-nav-space'
import {
  advance, canSettle, choose, formatChanges, getEvent, heirs, newGame, outcomeReasons, realms, settle, stats,
  type Decision, type GameState as Game, type Outcome,
} from '@/sect-game/engine.js'
import { sects } from '@/sect-game/story.js'
import { endings, relics } from '@/sect-game/endings.js'
import { heroUrl } from '@/sect-game/hero-art'
import './index.css'

type Ending = (typeof endings)[number]
type Screen = 'home' | 'setup' | 'play' | 'archive' | 'detail'
type RecordEntry = {
  outcome: Outcome
  realm: number
  heir: Game['heir']
  decisions?: Decision[]
}
type Profile = { game: Game | null; unlocked: Record<string, RecordEntry>; feedEntry: string }
type Badge = keyof typeof stats

const storageKey = 'qinglan_sect_journal_v1'
const path = '/pages/index/index'
const metrics: Badge[] = ['life', 'legacy', 'treasury', 'power', 'fame', 'morale']

function readProfile(): Profile {
  try {
    const saved = Taro.getStorageSync(storageKey) as Profile | undefined
    if (saved && typeof saved.feedEntry === 'string' && saved.unlocked && typeof saved.unlocked === 'object') {
      return saved
    }
  } catch {
    // Keep the current session playable when the host cannot access storage.
  }
  return { game: null, unlocked: {}, feedEntry: '' }
}

function Changes({ changes }: { changes: Parameters<typeof formatChanges>[0] }) {
  const values = formatChanges(changes)
  if (!values.length) return null
  return (
    <View className='sect-changes'>
      {values.map(({ key, label, value, unit }) => (
        <Text className={value > 0 ? 'sect-change gain' : 'sect-change cost'} key={key}>
          {label} {value > 0 ? '+' : ''}{value}{unit}
        </Text>
      ))}
    </View>
  )
}

function Stats({ game }: { game: Game }) {
  return (
    <View className='sect-stats'>
      {metrics.map((id) => (
        <View className={id === 'life' || id === 'legacy' ? 'sect-metric sect-metric-time' : 'sect-metric'} key={id}>
          <Text className='sect-metric-label'>{stats[id]}</Text>
          <Text className='sect-metric-value'>
            {game[id]}{id === 'life' || id === 'legacy' ? ' 年' : ''}
          </Text>
        </View>
      ))}
    </View>
  )
}

export default function IndexPage() {
  const profileRef = useRef<Profile | null>(null)
  const [profile, setProfile] = useState(readProfile)
  if (!profileRef.current) profileRef.current = profile
  const [screen, setScreen] = useState<Screen>('home')
  const [detailId, setDetailId] = useState('')
  const [sharedId, setSharedId] = useState('')
  const [selectedSect, setSelectedSect] = useState('')
  const [selectedRelic, setSelectedRelic] = useState('')
  const [pendingEntry, setPendingEntry] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [storageError, setStorageError] = useState(false)
  const [heroFailed, setHeroFailed] = useState(false)

  function commit(previous: Profile, game: Game | null, feedEntry = previous.feedEntry) {
    const next = { ...previous, game, feedEntry }
    const outcome = game?.phase === 'ended' ? game.outcome : null
    if (game && outcome) {
      next.unlocked = {
        ...previous.unlocked,
        [outcome.endingId]: { outcome, realm: game.realm, heir: game.heir, decisions: game.log.slice(-3) },
      }
    }
    profileRef.current = next
    setProfile(next)
    try {
      Taro.setStorageSync(storageKey, next)
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }

  function start(sect: string, relic = '', feedEntry = '') {
    const previous = profileRef.current ?? profile
    const hasRelic = endings.some((ending) => ending.relic === relic && previous.unlocked[ending.id])
    const first = Object.keys(previous.unlocked).length === 0
    commit(previous, newGame({ sect, relic: hasRelic ? relic : null, first }), feedEntry)
    setConfirm(false)
    setPendingEntry('')
    setScreen('play')
  }

  useLoad((params) => {
    const ending = endings.find(({ id }) => id === params?.ending)
    if (ending) {
      setSharedId(ending.id)
      setDetailId(ending.id)
      setScreen('detail')
      return
    }
    const incoming = sects.find(({ id }) => id === params?.sect)
    const entry = typeof params?.entry === 'string' && /^[a-z0-9-]{1,64}$/.test(params.entry) ? params.entry : ''
    if (!incoming || !entry) return

    const current = profileRef.current ?? profile
    if (entry === current.feedEntry) {
      if (current.game) setScreen('play')
      return
    }
    setSelectedSect(incoming.id)
    if (current.game && current.game.phase !== 'ended') {
      setPendingEntry(entry)
      setScreen('setup')
      return
    }
    start(incoming.id, '', entry)
  })

  const game = profile.game
  const outcome = game?.phase === 'ended' ? game.outcome : null
  const result = endings.find(({ id }) => id === outcome?.endingId)
  const detail = endings.find(({ id }) => id === detailId)
  const detailRecord = detail && profile.unlocked[detail.id]
  const shareEnding = screen === 'detail' ? detail : screen === 'play' ? result : undefined
  const unlockedCount = endings.filter(({ id }) => profile.unlocked[id]).length
  const unlockedRelics = relics.filter(({ id }) => endings.some((ending) => ending.relic === id && profile.unlocked[ending.id]))

  useShareAppMessage(() => ({
    targetType: 2 as const,
    title: shareEnding ? `我在青岚宗遇见了「${shareEnding.title}」` : '宗门掌门模拟器',
    path: shareEnding ? `${path}?ending=${encodeURIComponent(shareEnding.id)}` : path,
  }))

  function transition(action: (running: Game) => Game, phase?: Game['phase']) {
    const previous = profileRef.current ?? profile
    if (!previous.game || previous.game.phase === 'ended' || (phase && previous.game.phase !== phase)) return
    const next = action(previous.game)
    if (next !== previous.game) commit(previous, next)
  }

  function openSetup() {
    setSelectedSect('')
    setSelectedRelic('')
    setPendingEntry('')
    setConfirm(false)
    setScreen('setup')
  }

  function openEnding(ending: Ending) {
    setSharedId('')
    setDetailId(ending.id)
    setScreen('detail')
  }

  const isActive = game && game.phase !== 'ended'
  const currentEvent = screen === 'play' && isActive && game.phase !== 'feedback' ? getEvent(game) : null
  const visibleDetail = detail && (profile.unlocked[detail.id] || sharedId === detail.id)
  const isOver = screen === 'play' && game?.phase === 'ended'

  return (
    <View className='sect-page'>
      <CustomNavSpace />
      <View className='sect-page-inner'>
        {screen !== 'home' && (<View className='sect-top'>
          <Button className='sect-small' variant='outline' onClick={() => {
            setConfirm(false)
            setScreen(screen === 'detail' && !sharedId ? 'archive' : 'home')
          }}>
            {screen === 'detail' && !sharedId ? '返回图鉴' : '回山门'}
          </Button>
          {screen === 'play' && <Text className='sect-top-label'>第 {game?.year ?? 0} 年 · {game ? realms[game.realm] : ''}</Text>}
        </View>)}

        {storageError && <Text className='sect-alert'>设备暂时无法保存进度，本次仍可继续。</Text>}

        {screen === 'home' && <View className='sect-panel sect-hero'>
          {heroUrl && !heroFailed && <Image className='sect-hero-image' mode='aspectFill' src={heroUrl} onError={() => setHeroFailed(true)} />}
          <Text className='sect-kicker'>青岚宗 · 山门告急</Text>
          <Text className='sect-title'>宗门掌门模拟器</Text>
          <Text className='sect-copy'>师父渡劫后失踪，留给你七名弟子、三十块灵石和十年重建之期。</Text>
          <Text className='sect-copy'>这一生，你能把青岚宗交给谁？</Text>
          <View className='sect-actions'>
            {isActive && <Button className='sect-primary' onClick={() => setScreen('play')}>继续掌门生涯</Button>}
            {!isActive && <Button className='sect-primary' onClick={openSetup}>接下掌门令</Button>}
            <Button className='sect-secondary' variant='outline' onClick={() => setScreen('archive')}>结局图鉴 {unlockedCount}/{endings.length}</Button>
          </View>
        </View>}

        {screen === 'setup' && <View className='sect-panel'>
          <Text className='sect-title'>择一门传承</Text>
          {isActive && <View className='sect-inset'>
            <Text className='sect-copy'>山中还有一局掌门生涯。另立山门会覆盖这局进度。</Text>
            <Button className='sect-secondary' variant='outline' onClick={() => setScreen('play')}>继续原有生涯</Button>
          </View>}
          {sects.map((sect) => <Button
            className={selectedSect === sect.id ? 'sect-option sect-selected' : 'sect-option'}
            key={sect.id}
            variant='outline'
            onClick={() => setSelectedSect(sect.id)}
          >
            <View className='sect-option-content'>
              <Text className='sect-option-title'>{sect.title}</Text>
              <Text className='sect-copy'>{sect.text}</Text>
              <Changes changes={sect.change} />
            </View>
          </Button>)}
          {unlockedRelics.length > 0 && <View className='sect-inset'>
            <Text className='sect-heading'>携一件掌门遗物</Text>
            <Button className={selectedRelic ? 'sect-option' : 'sect-option sect-selected'} variant='outline' onClick={() => setSelectedRelic('')}>空手开宗</Button>
            {unlockedRelics.map((relic) => <Button
              className={selectedRelic === relic.id ? 'sect-option sect-selected' : 'sect-option'} key={relic.id} variant='outline'
              onClick={() => setSelectedRelic(relic.id)}
            >
              <View className='sect-option-content'>
                <Text className='sect-option-title'>{relic.title}</Text>
                <Text className='sect-copy'>{relic.text}</Text>
                <Changes changes={relic.change} />
              </View>
            </Button>)}
          </View>}
          <Button className='sect-primary' disabled={!selectedSect} onClick={() => start(selectedSect, selectedRelic, pendingEntry || undefined)}>
            {isActive ? '另立山门' : '以此开宗'}
          </Button>
        </View>}

        {screen === 'play' && game && <>
          <Stats game={game} />
          {currentEvent && <View className='sect-panel'>
            {game.phase === 'crisis' && <Text className='sect-alert'>宗门告急</Text>}
            <Text className='sect-title'>{currentEvent.title}</Text>
            <Text className='sect-copy'>{currentEvent.text}</Text>
            {currentEvent.options.map((option, index) => <Button
              className='sect-option'
              disabled={Boolean(option.disabled)}
              key={option.label}
              variant='outline'
              onClick={() => {
                setConfirm(false)
                transition((running) => choose(running, index), game.phase)
              }}
            >
              <View className='sect-option-content'>
                <Text className='sect-option-title'>{option.label}</Text>
                {option.text && <Text className='sect-copy'>{option.text}</Text>}
                {option.disabled && <Text className='sect-alert'>财库不足</Text>}
                <Changes changes={option.change} />
              </View>
            </Button>)}
          </View>}
          {game.phase === 'feedback' && game.feedback && <View className='sect-panel'>
            <Text className='sect-title'>{game.feedback.title}</Text>
            <Text className='sect-copy'>{game.feedback.text}</Text>
            <Changes changes={game.feedback.changes} />
            {game.feedback.realm && <Text className='sect-copy'>境界提升至{game.feedback.realm}</Text>}
            {game.feedback.heir && <Text className='sect-copy'>{game.feedback.heir}承接宗门传承</Text>}
            <Button className='sect-primary' onClick={() => transition(advance, 'feedback')}>继续经营</Button>
          </View>}
          {!isOver && (confirm ? <View className='sect-panel'>
            <Text className='sect-heading'>现在为这段生涯立传？</Text>
            <Text className='sect-copy'>青岚宗的命运将按当前局势写入图鉴。</Text>
            <Button className='sect-primary' onClick={() => {
              if (game && canSettle(game)) transition(settle)
              setConfirm(false)
            }}>确认结算</Button>
            <Button className='sect-secondary' variant='outline' onClick={() => setConfirm(false)}>返回经营</Button>
          </View> : canSettle(game) && <Button className='sect-secondary' variant='outline' onClick={() => setConfirm(true)}>结算当前命运</Button>)}
          {isOver && result && outcome && <View className='sect-panel'>
            <Text className='sect-kicker'>{result.titleOfMaster}</Text>
            <Text className='sect-title'>{result.title}</Text>
            <Text className='sect-copy'>{result.text}</Text>
            <View className='sect-inset'>
              <Text className='sect-copy'>{game.life > 0 ? '落笔时' : '终年'} {outcome.age} 岁 · {realms[game.realm]}</Text>
              <Text className='sect-copy'>青岚宗预计存续 {outcome.legacy} 年</Text>
              {game.heir && <Text className='sect-copy'>继承人 {heirs[game.heir]}</Text>}
              <Text className='sect-copy'>{outcomeReasons[outcome.reason]}</Text>
            </View>
            <Text className='sect-heading'>掌门手记</Text>
            {game.log.slice(-3).map(({ year, title, label }, index) => (
              <Text className='sect-copy' key={`${year}-${index}`}>第 {year} 年 · {title} · {label}</Text>
            ))}
            <Button className='sect-primary' onClick={openSetup}>再当一次掌门</Button>
            <Button className='sect-secondary' variant='outline' onClick={() => setScreen('archive')}>查看结局图鉴</Button>
            <Button className='sect-secondary' variant='outline' openType='share'>分享宗门结局</Button>
          </View>}
        </>}

        {screen === 'archive' && <View className='sect-panel'>
          <Text className='sect-title'>结局图鉴</Text>
          <Text className='sect-copy'>已收录 {unlockedCount}/{endings.length}</Text>
          {[...new Set(endings.map(({ group }) => group))].map((group) => <View className='sect-archive' key={group}>
            <Text className='sect-heading'>{group}</Text>
            {endings.filter((ending) => ending.group === group).map((ending) => <Button
              className='sect-option' variant='outline' key={ending.id} onClick={() => openEnding(ending)}
            >
              <View className='sect-option-content'>
                <Text className='sect-option-title'>{profile.unlocked[ending.id] ? ending.title : '未解之卷'}</Text>
                <Text className='sect-copy'>{profile.unlocked[ending.id] ? ending.titleOfMaster : ending.hint}</Text>
              </View>
            </Button>)}
          </View>)}
        </View>}

        {screen === 'detail' && detail && <View className='sect-panel'>
          <Text className='sect-kicker'>{detail.group}</Text>
          <Text className='sect-title'>{visibleDetail ? detail.title : '未解之卷'}</Text>
          {visibleDetail && <Text className='sect-heading'>{detail.titleOfMaster}</Text>}
          <Text className='sect-copy'>{visibleDetail ? detail.text : detail.hint}</Text>
          {detailRecord && <View className='sect-inset'>
            <Text className='sect-copy'>掌门 {detailRecord.outcome.age} 岁 · {realms[detailRecord.realm]}</Text>
            <Text className='sect-copy'>预计存续 {detailRecord.outcome.legacy} 年</Text>
            {detailRecord.heir && <Text className='sect-copy'>继承人 {heirs[detailRecord.heir]}</Text>}
            {detailRecord.decisions?.map(({ year, title, label }, index) => (
              <Text className='sect-copy' key={`${year}-${index}`}>第 {year} 年 · {title} · {label}</Text>
            ))}
          </View>}
          {visibleDetail && <Button className='sect-secondary' variant='outline' openType='share'>分享宗门结局</Button>}
          {sharedId && <Button className='sect-primary' onClick={() => setScreen('home')}>到青岚宗看看</Button>}
        </View>}
      </View>
    </View>
  )
}
