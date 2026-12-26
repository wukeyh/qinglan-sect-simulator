import { useEffect, useRef, useState } from 'react'
import { Text, View } from '@tarojs/components'
import Taro, { useDidHide, useDidShow, useLoad, useShareAppMessage } from '@tarojs/taro'
import { Button } from '@open-dy/vibecoding-sdk-taro/ui/button'
import { CustomNavSpace } from '@/components/custom-nav-space'
import {
  act,
  advance,
  canSettle,
  choose,
  getActions,
  getEvent,
  getProgress,
  newGame,
  nominate,
  realms,
  retire,
  masterPortrait,
  sceneFace,
  faceOf,
  settle,
  startAge,
  stats,
  type GameState as Game,
  type Option,
} from '@/sect-game/game.js'
import { commitProfile, readProfile, persistProfile, storageWarning } from '@/sect-game/profile.js'
import { sects } from '@/sect-game/story.js'
import { endings } from '@/sect-game/endings.js'
import { endings as oldEndings } from '@/sect-game/v1/endings.js'
import { art } from '@/sect-game/hero-art'
import { createLandingBgm, type LandingBgm } from '@/sect-game/landing-audio'
import {
  background,
  ChangesView,
  EndingView,
  heirName,
  Illustration,
  Journal,
  People,
  Pick,
  Situation,
  Status,
} from './panels'

type Screen = 'home' | 'setup' | 'play' | 'archive' | 'detail' | 'shared'
type Panel = '' | '手札' | '指点' | '门人' | '手札门人'
type Confirmation = '' | 'replace' | 'retire' | 'settle' | 'risk'
const groups = ['修行', '宗务', '门人', '游历']
const summaries = ['闭关 · 突破', '经营 · 修缮', '收徒 · 指点', '历练 · 炼丹']
const volumes = ['全部', '已收录', '未收录', ...new Set(endings.map(({ group }) => group))]
const pagePath = '/pages/index/index'
const specialties: Record<string, string> = {
  sword: '危急时可拆剑阵，掩护弟子撤离。',
  pill: '灵田枯竭时，配制救田丹可节省灵石。',
  beast: '兽潮来时可安抚兽群，保留守山战力。',
}
const setup = sects.map((sect) => ({ ...sect, initial: newGame({ sect: sect.id, seed: 0 }) }))

function sceneTitle(game: Game) {
  if (game.phase === 'feedback') return game.feedback?.title
  if (game.phase === 'manage') return '安排宗务'
  return getEvent(game)?.title
}

function hasRoster(record?: Partial<Game> | null): record is Game {
  return record?.version === 2 && !!record.rosterVersion && !!record.people && !!record.phase
}

export default function IndexPage() {
  const storage = {
    get: (key: string) => Taro.getStorageSync(key),
    set: (key: string, value: string) => Taro.setStorageSync(key, value),
  }
  const [profile, setProfile] = useState(() => readProfile(storage))
  const latest = useRef(profile)
  const [storageError, setStorageError] = useState(() => storageWarning(profile))
  const [screen, setScreen] = useState<Screen>('home')
  const [panel, setPanel] = useState<Panel>('')
  const [member, setMember] = useState('')
  const [past, setPast] = useState(false)
  const [group, setGroup] = useState(groups[0])
  const [report, setReport] = useState<Game['feedback']>(null)
  const [confirm, setConfirm] = useState<Confirmation>('')
  const [risk, setRisk] = useState<{ option: Option; action: (s: Game) => Game } | null>(null)
  const [selectedSect, setSelectedSect] = useState('sword')
  const [pendingEntry, setPendingEntry] = useState('')
  const [filter, setFilter] = useState('全部')
  const [detailId, setDetailId] = useState('')
  const musicOnRef = useRef(false)
  const musicRef = useRef<LandingBgm | null>(null)
  const game = profile.run
  const active = game && game.phase !== 'ended'
  const playing = screen === 'play' && active
  const incomingShare = screen === 'shared'
  const result =
    screen === 'play' && !active
      ? (game?.version === 1 ? oldEndings : endings).find((item) => item.id === game?.outcome?.endingId)
      : undefined
  const detailRecord = !incomingShare ? profile.records[detailId] : undefined
  const detail = (detailRecord?.version === 1 ? oldEndings : endings).find(({ id }) => id === detailId)
  const shareable = result || ((screen === 'detail' && detailRecord) || incomingShare ? detail : undefined)
  const count = endings.filter(({ id }) => profile.records[id]).length
  const chosen = setup.find(({ id }) => id === selectedSect) || setup[0]

  function startMusic() {
    if (!musicRef.current) {
      musicRef.current = createLandingBgm(() => {
        musicOnRef.current = false
      })
    }
    if (!musicRef.current) {
      musicOnRef.current = false

      return
    }
    musicOnRef.current = true
    try {
      void musicRef.current.play()
    } catch {
      musicOnRef.current = false

    }
  }

  useDidHide(() => {
    musicRef.current?.pause()
  })

  useDidShow(() => {
    if (musicOnRef.current) void musicRef.current?.play()
    else startMusic()
  })

  useEffect(() => () => {
    musicRef.current?.destroy()
    musicRef.current = null
  }, [])

  const reading = screen === 'detail' ? detailRecord : game
  const roster = panel !== '' && panel !== '手札' && hasRoster(reading) ? reading : null
  function openRoster(teaching = false) {
    setMember('')
    setPast(!teaching && reading?.disciples === 0)
    setPanel(teaching ? '指点' : panel === '手札' ? '手札门人' : '门人')
  }
  const rosterLink = hasRoster(reading) ? (
    <Button className='ql-secondary' variant='outline' onClick={() => openRoster()}>
      门人册 · 在宗 {reading.disciples} 人 ›
    </Button>
  ) : null
  function navigate(to: Screen) {
    setMember('')
    setPast(false)
    setConfirm('')
    setRisk(null)
    setPanel('')
    setScreen(to)
  }

  function commit(run: Game, feedEntry?: string) {
    const { profile: next, warning } = persistProfile(storage, commitProfile(latest.current, run, feedEntry))
    if (next.run?.runId !== latest.current.run?.runId) setGroup(groups[0])
    setReport(null)
    latest.current = next
    setProfile(next)
    setStorageError(warning)
    setPendingEntry('')
    navigate(next.run ? 'play' : 'home')
  }

  function resume() {
    startMusic()
    if (!game || latest.current.run !== game) return
    if (pendingEntry) commit(game, pendingEntry)
    else navigate('play')
  }

  function begin() {
    startMusic()
    if (latest.current !== profile) return
    if (active && confirm !== 'replace') {
      setConfirm('replace')
      return
    }
    commit(newGame({ sect: selectedSect }), pendingEntry || undefined)
  }

  function transition(action: (s: Game) => Game) {
    // Reject a second tap from a stale render even if the next event has the same phase.
    if (!game || !active || latest.current.run !== game) return
    const next = action(game)
    if (next !== game) commit(next)
  }

  function attempt(option: Option, action: (s: Game) => Game, inline = false) {
    if (!game || latest.current.run !== game || option.disabled) return
    if (option.warning || option.failureChange || option.effect?.end === 'retire') {
      setRisk({ option, action })
      setConfirm('risk')
      return
    }
    const next = action(game)
    if (next === game) return
    if (inline && next.phase === 'feedback' && !next.pending) {
      const after = advance(next)
      if (after.phase === 'manage') {
        commit(after)
        if (latest.current.run === after) setReport(next.feedback)
        return
      }
    }
    commit(next)
  }

  function openSetup() {
    startMusic()
    setSelectedSect(game?.sect || 'sword')
    setPendingEntry('')
    navigate('setup')
  }

  function openArchive() {
    setFilter('全部')
    navigate('archive')
  }

  useLoad((params) => {
    if (params?.ending) {
      const ending = endings.find(({ id }) => id === params.ending)
      if (ending) {
        setDetailId(ending.id)
        navigate('shared')
      }
      return
    }
    const sect = sects.find(({ id }) => id === params?.sect)
    const entry = typeof params?.entry === 'string' && /^[a-z0-9-]{1,64}$/.test(params.entry) ? params.entry : ''
    if (sect && entry) startMusic()
    if (!sect || !entry) return
    const saved = latest.current
    if (entry === saved.feedEntry) {
      if (saved.run) navigate('play')
    } else if (saved.run && saved.run.phase !== 'ended') {
      setSelectedSect(sect.id)
      setPendingEntry(entry)
      navigate('setup')
    } else {
      commit(newGame({ sect: sect.id }), entry)
    }
  })

  useShareAppMessage(() => ({
    targetType: 2 as const,
    title: shareable ? '青岚宗志 · ' + shareable.title : '宗门掌门模拟器',
    path: shareable ? pagePath + '?ending=' + encodeURIComponent(shareable.id) : pagePath,
  }))

  useEffect(() => {
    void Taro.pageScrollTo({ scrollTop: 0, duration: 0 }).catch(() => {})
  }, [screen, panel, member, past, confirm, game])

  const event = playing && !panel && game ? getEvent(game) : null
  const actions = playing && game?.phase === 'manage' ? getActions(game) : []
  const canRetire = game?.phase === 'manage' && game.heir && game.heirValid
  const progress = playing && game ? getProgress(game) : null
  const feedback = playing ? game?.feedback : null
  const next = game && feedback ? advance(game) : null
  const eligible = playing && !!game && canSettle(game)
  const entries = endings
    .filter(
      ({ id, group }) =>
        filter === '全部' || filter === group || filter === (profile.records[id] ? '已收录' : '未收录'),
    )
    .sort((a, b) => Number(!!profile.records[b.id]) - Number(!!profile.records[a.id]))
  const returnLabel =
    roster && member && !confirm ? '门人册' : panel || confirm ? '返回' : screen === 'detail' ? '图鉴' : '山门'
  function back() {
    if (confirm) setConfirm('')
    else if (roster && member) setMember('')
    else if (panel) setPanel(panel === '手札门人' ? '手札' : '')
    else navigate(screen === 'detail' ? 'archive' : 'home')
  }

  return (
    <View className='ql-page'>
      <View className='ql-mountains' style={background()}>
        <View className='ql-shade'>
          <CustomNavSpace />
          {screen !== 'home' && (
            <View className='ql-nav'>
              <Button className='ql-nav-button' variant='ghost' onClick={back}>
                ‹ {returnLabel}
              </Button>
              <Text className='ql-nav-title'>
                {roster && !confirm
                  ? member
                    ? '门人小传'
                    : '青岚宗'
                  : playing && game
                    ? startAge +
                      game.year +
                      ' 岁 · ' +
                      (sects.find((s) => s.id === game.sect)?.title.slice(0, 2) || '青岚') +
                      ' · ' +
                      realms[game.realm]
                    : screen === 'setup'
                      ? '接掌青岚'
                      : result
                        ? '宗门结局'
                        : '宗门志'}
              </Text>
              {roster ? (
                <Button
                  className='ql-nav-button'
                  variant='ghost'
                  onClick={() => {
                    setConfirm('')
                    setPanel('')
                    setMember('')
                  }}
                >
                  合上
                </Button>
              ) : playing ? (
                <Button
                  className='ql-nav-button'
                  variant='ghost'
                  onClick={() => {
                    setConfirm('')
                    setPanel(panel === '手札' ? '' : '手札')
                  }}
                >
                  {panel === '手札' ? '合上' : '手札'}
                </Button>
              ) : shareable ? (
                <Button className='ql-nav-button' variant='ghost' openType='share'>
                  分享
                </Button>
              ) : (
                <Text className='ql-fine'>青岚宗</Text>
              )}
            </View>
          )}
          {playing && game && (!panel || !!confirm) ? <Status game={game} /> : null}
        </View>
      </View>
      {storageError ? <Text className='ql-alert'>{storageError}</Text> : null}

      {screen === 'home' ? (
        <View className='ql-cover' style={background(art.sun || art.hero)}>
          <View className='ql-cover-shade'>
            <View className='ql-body'>
              <Text className='ql-gold'>青岚宗 · 一生一局</Text>
              <Text className='ql-cover-title'>宗门掌门模拟器</Text>
              <Text className='ql-copy'>三十六岁接印，十年后仙盟重审。{'\n'}这一世，青岚宗能在你手上走多远？</Text>
              {active ? (
                <View className='ql-resume'>
                  <Text>
                    {game.version === 2 ? '此生未完' : '旧卷 · 十年制'} · {startAge + game.year} 岁 ·{' '}
                    {realms[game.realm]}
                  </Text>
                  <Text className='ql-fine'>
                    执掌 {game.year} 年 · {sceneTitle(game)}
                  </Text>
                </View>
              ) : null}
              <Button className='ql-primary' onClick={active ? resume : openSetup}>
                {active ? '继续此生' : '接下掌门令'}
              </Button>
              <View className='ql-line'>
                {active ? (
                  <Button className='ql-link' variant='ghost' onClick={openSetup}>
                    另起一局
                  </Button>
                ) : null}
                {game?.phase === 'ended' && (
                  <Button className='ql-link' variant='ghost' onClick={resume}>
                    重温上局
                  </Button>
                )}
                <Button className='ql-link' variant='ghost' onClick={openArchive}>
                  结局图鉴 · {count}/{endings.length}
                </Button>
              </View>
            </View>
          </View>
        </View>
      ) : (
        <View className='ql-body'>
          {confirm === 'risk' && risk ? (
            <>
              <Text className='ql-eyebrow ql-cost'>
                {risk.option.effect?.end === 'retire' ? '交印后此生结束' : '此举有风险'}
              </Text>
              <Text className='ql-title'>{risk.option.label}</Text>
              <Text className='ql-copy'>{risk.option.text}</Text>
              {risk.option.warning ? <Text className='ql-cost'>{risk.option.warning}</Text> : null}
              {risk.option.failureChange ? <Text className='ql-fine'>成功时</Text> : null}
              <ChangesView change={risk.option.change} />
              {risk.option.failureChange ? (
                <>
                  <Text className='ql-fine'>失败时</Text>
                  <ChangesView change={risk.option.failureChange} />
                </>
              ) : null}
              <Button className='ql-primary' onClick={() => transition(risk.action)}>
                {risk.option.effect?.end === 'retire' ? '确认交印' : '仍然如此'}
              </Button>
              <Button className='ql-link' variant='ghost' onClick={() => setConfirm('')}>
                再想一想
              </Button>
            </>
          ) : !!confirm && game ? (
            <>
              <Text className='ql-title'>
                {confirm === 'replace' ? '另起一局？' : confirm === 'retire' ? '正式交印？' : '就此封卷？'}
              </Text>
              <Situation game={game} />
              <Text className='ql-copy'>
                {confirm === 'replace'
                  ? '将放弃当前进度，从三十六岁重新接印。这局不会计入图鉴。'
                  : confirm === 'retire'
                    ? '将掌门印交给' + heirName(game) + '。此生到此结束，随后可查看宗门后世。'
                    : '将按当前局势结算，写下这一世的结局。封卷后无法继续经营。'}
              </Text>
              {confirm === 'settle' && game.pending ? (
                <Text className='ql-cost'>
                  {game.pending.paid ? '已付 ' + game.pending.paid + ' 灵石。' : ''}
                  封卷将取消余下行动，不再获得收益。
                </Text>
              ) : null}
              <Button
                className='ql-primary'
                onClick={confirm === 'replace' ? resume : () => transition(confirm === 'retire' ? retire : settle)}
              >
                {confirm === 'replace' ? '继续原局' : confirm === 'retire' ? '确认交印' : '确认封卷'}
              </Button>
              <Button
                className='ql-link'
                variant='ghost'
                onClick={confirm === 'replace' ? begin : () => setConfirm('')}
              >
                {confirm === 'replace' ? '放弃原局，以' + chosen.title : '继续经营'}
              </Button>
            </>
          ) : roster ? (
            <People
              game={roster}
              past={past}
              teaching={panel === '指点'}
              selected={member}
              onSelect={setMember}
              onTab={setPast}
              onTeach={(p, plan) => attempt(plan, (s) => act(s, 'teach', p.id))}
              onNominate={(id) => transition((s) => nominate(s, id))}
              onRetire={() => setConfirm('retire')}
            />
          ) : screen === 'setup' ? (
            <>
              <Text className='ql-title'>择一门传承</Text>
              {active ? (
                <View className='ql-inset'>
                  <Text className='ql-copy'>山中还有一局，停在「{sceneTitle(game)}」。</Text>
                  <Button className='ql-secondary' variant='outline' onClick={resume}>
                    继续原局
                  </Button>
                </View>
              ) : (
                <Text className='ql-copy'>师父渡劫未归。山上还剩七名弟子，库里只余三十块灵石。</Text>
              )}
              {setup.map(({ id, title, change }) => (
                <Button
                  key={id}
                  variant='outline'
                  className={id === selectedSect ? 'ql-choice ql-selected' : 'ql-choice'}
                  onClick={() => setSelectedSect(id)}
                >
                  <Illustration kind={id} />
                  <View className='ql-column'>
                    <Text className='ql-strong'>
                      {title}
                      {id === selectedSect ? ' · ✓' : ''}
                    </Text>
                    <ChangesView change={change} />
                  </View>
                </Button>
              ))}
              <View className='ql-inset'>
                <Text className='ql-copy'>{specialties[selectedSect]}</Text>
                <Text className='ql-fine'>
                  寿元 {chosen.initial.life} 年 · 香火 {chosen.initial.legacy} 年
                </Text>
                <Text className='ql-fine'>
                  财库 {chosen.initial.treasury} · 战力 {chosen.initial.power} · 声望 {chosen.initial.fame} · 人心{' '}
                  {chosen.initial.morale}
                </Text>
              </View>
              <Button className='ql-primary' onClick={begin}>
                {active ? '另起一局' : '以' + chosen.title}
              </Button>
            </>
          ) : playing && game ? (
            <>
              {panel === '手札' ? (
                <>
                  <View className='ql-line'>
                    <Text className='ql-title'>掌门手札</Text>
                    <Illustration kind={masterPortrait(game)} large />
                  </View>
                  <Situation game={game} />
                  {game.version === 2 && (
                    <>
                      <Text className='ql-fine'>
                        修为 {game.cultivation}
                        {progress?.required ? ' / ' + progress.required : ''} · 已完成 {game.actions} 次主行动
                      </Text>
                      {rosterLink}
                      {canRetire ? (
                        <Button className='ql-secondary' variant='outline' onClick={() => setConfirm('retire')}>
                          交印退位
                        </Button>
                      ) : null}
                    </>
                  )}
                  <Journal entries={game.log} />
                  <Button className='ql-primary' onClick={() => setPanel('')}>
                    合上手札
                  </Button>
                </>
              ) : game.phase === 'manage' ? (
                <>
                  <View className='ql-line'>
                    <Text className='ql-title'>掌门事务</Text>
                    <Text className='ql-eyebrow'>
                      修为 {game.cultivation} / {progress?.required}
                    </Text>
                  </View>
                  {report ? (
                    <View className='ql-inset'>
                      <Text className='ql-strong'>{report.title}</Text>
                      <ChangesView change={report.changes} />
                    </View>
                  ) : null}
                  <View className='ql-grid'>
                    {groups.map((name, index) => (
                      <Button
                        key={name}
                        variant='outline'
                        className={name === group ? 'ql-action ql-selected' : 'ql-action'}
                        onClick={() => setGroup(name)}
                      >
                        <Illustration kind={name} />
                        <Text className='ql-subtitle'>{name}</Text>
                        <Text className='ql-caption'>{summaries[index]}</Text>
                      </Button>
                    ))}
                  </View>
                  <Text className='ql-fine'>以下为完成时的净变化，已扣除耗时。途中遇事会暂停。</Text>
                  {actions
                    .filter((a) => a.group === group)
                    .map((a) => (
                      <View className='ql-stack' key={a.id}>
                        <Pick
                          option={a}
                          onPick={() =>
                            a.id === 'teach'
                              ? openRoster(true)
                              : attempt(a, (s) => act(s, a.id), a.id !== 'break' && a.id !== 'recruit')
                          }
                        />
                        {a.risky ? (
                          <Pick
                            option={a.risky}
                            onPick={() => a.risky && attempt(a.risky, (s) => act(s, 'risk'))}
                          />
                        ) : null}
                      </View>
                    ))}
                  {group === '门人' && rosterLink}
                  {canRetire ? (
                    <Button className='ql-secondary' variant='outline' onClick={() => setConfirm('retire')}>
                      交印给{heirName(game)}，退位
                    </Button>
                  ) : null}
                </>
              ) : event ? (
                <>
                  <View className='ql-line'>
                    <View className='ql-column'>
                      <Text className={game.phase === 'crisis' ? 'ql-eyebrow ql-cost' : 'ql-eyebrow'}>
                        {game.phase === 'crisis' && game.crisis
                          ? '告急 · ' + stats[game.crisis] + '已耗尽'
                          : event.years
                            ? '此事历时 ' + event.years + ' 年'
                            : '第 ' + game.year + ' 年 · 山门议事'}
                      </Text>
                      <Text className='ql-title'>{event.title}</Text>
                    </View>
                    <Illustration
                      kind={sceneFace(game, event) || (game.phase === 'crisis' ? '灯火' : '山门')}
                      name={event.id === 'life' && game.heir ? heirName(game) : undefined}
                      large
                    />
                  </View>
                  <Text className='ql-copy'>{event.text}</Text>
                  {game.pending ? (
                    <Text className='ql-note'>
                      {game.pending.label}暂缓 · 还需 {game.pending.remaining} 年
                    </Text>
                  ) : null}
                  {event.options.map((option, index) => (
                    <Pick
                      option={option}
                      key={index}
                      compact={event.id === 'ledger'}
                      onPick={() => attempt(option, (s) => choose(s, index))}
                    />
                  ))}
                </>
              ) : feedback ? (
                <>
                  <View className='ql-line'>
                    <Text className='ql-eyebrow'>
                      {feedback.years
                        ? '历时 ' + feedback.years + ' 年'
                        : feedback.milestone
                          ? '宗门大事'
                          : '掌门手札'}
                    </Text>
                    <Text className='ql-rank'>已录</Text>
                  </View>
                  <View className='ql-line'>
                    <Text className='ql-title'>{feedback.title}</Text>
                    {feedback.personId ? (
                      <Illustration
                        kind={faceOf(game, feedback.personId)}
                        name={game.people?.[feedback.personId]?.name}
                        large
                      />
                    ) : (
                      feedback.realm && <Illustration kind={masterPortrait(game)} large />
                    )}
                  </View>
                  <Text className='ql-copy'>{feedback.text}</Text>
                  <ChangesView change={feedback.changes} game={game} />
                  {feedback.realm ? <Text className='ql-gain'>境界提升至{feedback.realm}</Text> : null}
                  {feedback.heir ? <Text className='ql-gain'>首徒 · {feedback.heir}</Text> : null}
                  {game.pending ? (
                    <Text className='ql-note'>
                      {game.pending.label}还需 {game.pending.remaining} 年
                    </Text>
                  ) : null}
                  <Button className='ql-primary' onClick={() => transition(() => next || game)}>
                    {next?.phase === 'ended'
                      ? '查看结局'
                      : next?.phase === 'crisis'
                        ? '应对危机'
                        : feedback.milestone
                          ? '继续执掌'
                          : next?.phase === 'event'
                            ? '处理' + getEvent(next)?.title
                            : next?.phase === 'feedback' && game.pending
                              ? '继续' + game.pending.label
                              : '继续经营'}
                  </Button>
                </>
              ) : null}
              {!panel &&
                (eligible ? (
                  <Button className='ql-link' variant='ghost' onClick={() => setConfirm('settle')}>
                    就此封卷
                  </Button>
                ) : (
                  (game.actions ?? game.turn ?? 0) < 3 &&
                  game.phase !== 'crisis' && <Text className='ql-note'>完成三次主行动后可主动封卷</Text>
                ))}
            </>
          ) : result && game?.outcome ? (
            <>
              <EndingView ending={result} record={{ ...game, outcome: game.outcome }} />
              <Text className='ql-note'>本结局第 {profile.records[result.id]?.count || 1} 次达成</Text>
              <Button className='ql-primary' onClick={openSetup}>
                再来一局
              </Button>
              <Button className='ql-secondary' variant='outline' onClick={openArchive}>
                结局图鉴 · {count}/{endings.length}
              </Button>
              {rosterLink}
              <Journal entries={game.log} />
            </>
          ) : screen === 'archive' ? (
            <>
              <View className='ql-line'>
                <View className='ql-column'>
                  <Text className='ql-title'>结局图鉴</Text>
                  <Text className='ql-eyebrow'>
                    已收录 {count} / {endings.length} · 共 {profile.completed} 局
                  </Text>
                </View>
                <Illustration kind='手札' />
              </View>
              {profile.completed > 0 && (
                <View className='ql-inset'>
                  <Text className='ql-copy'>
                    最长执掌 {profile.best.years} 年 · 最高 {realms[profile.best.realm]}
                  </Text>
                  <Text className='ql-fine'>宗门最长存续 {profile.best.legacy} 年</Text>
                </View>
              )}
              <View className='ql-filters'>
                {volumes.map((group) => (
                  <Button
                    className={filter === group ? 'ql-tag ql-tag-active' : 'ql-tag'}
                    variant='outline'
                    key={group}
                    onClick={() => setFilter(group)}
                  >
                    {group}
                  </Button>
                ))}
              </View>
              {entries.length === 0 && (
                <Text className='ql-note'>{filter === '未收录' ? '诸卷已齐。' : '这里还没有收录结局。'}</Text>
              )}
              {entries.map((ending) => {
                const record = profile.records[ending.id]
                return (
                  <Button
                    className='ql-choice'
                    variant='outline'
                    key={ending.id}
                    onClick={() => {
                      setDetailId(ending.id)
                      navigate('detail')
                    }}
                  >
                    <Illustration
                      kind={record ? faceOf(record, record.heir) || record.sect || '山门' : '封'}
                      name={record?.heir ? heirName(record) : undefined}
                    />
                    <View className='ql-column'>
                      <Text className='ql-strong'>{record ? ending.title : '未解之卷'}</Text>
                      <Text className='ql-fine'>
                        {record
                          ? ending.titleOfMaster + ' · ' + ending.group + ' · ' + (record.count || 1) + ' 次'
                          : ending.hint}
                      </Text>
                    </View>
                    <Text className='ql-arrow'>›</Text>
                  </Button>
                )
              })}
            </>
          ) : detail && (incomingShare || detailRecord) ? (
            <>
              <EndingView ending={detail} record={detailRecord} shared={incomingShare} />
              {detailRecord ? rosterLink : null}
              {detailRecord ? <Journal entries={detailRecord.log} /> : null}
              <Button className='ql-primary' onClick={back}>
                {incomingShare ? '到青岚宗看看' : '返回图鉴'}
              </Button>
            </>
          ) : (
            detail && (
              <>
                <Text className='ql-eyebrow'>{detail.group}</Text>
                <Text className='ql-title'>未解之卷</Text>
                <Text className='ql-copy'>{detail.hint}</Text>
                <Button className='ql-primary' onClick={back}>
                  收好线索
                </Button>
              </>
            )
          )}
        </View>
      )}
    </View>
  )
}
