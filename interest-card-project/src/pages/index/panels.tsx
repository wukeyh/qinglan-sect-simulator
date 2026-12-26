import { useState } from 'react'
import { Text, View } from '@tarojs/components'
import { Button } from '@open-dy/vibecoding-sdk-taro/ui/button'
import {
  formatChanges,
  getRoster,
  getLesson,
  faceOf,
  sprite,
  type Person,
  type Action,
  getProgress,
  heirs,
  outcomeReasons,
  realms,
  startAge,
  type Changes,
  type Decision,
  type GameState as Game,
  type Option,
} from '@/sect-game/game.js'
import { art } from '@/sect-game/hero-art'
import type { RecordEntry } from '@/sect-game/profile.js'
import { sects } from '@/sect-game/story.js'

const pictures = ['sword', 'pill', 'beast', 'su', 'gu', 'lin']
const symbols = ['修行', '宗务', '门人', '游历', '仙鹤', '山门', '灯火', '手札']
const stamps: Record<string, string> = { sword: '剑', pill: '丹', beast: '兽', su: '苏', gu: '顾', lin: '林' }
const labels = {
  life: '寿元',
  legacy: '香火',
  treasury: '财库',
  power: '战力',
  fame: '声望',
  morale: '人心',
  cultivation: '修为',
}
const resources = ['treasury', 'power', 'fame', 'morale'] as const

export function heirName(game: Partial<Game>) {
  return game.heir ? game.people?.[game.heir]?.name || heirs[game.heir] || '后进弟子' : '未指定'
}

export function background(source = art.hero || art.sun) {
  return source ? { backgroundImage: 'url("' + source + '")' } : {}
}

export function Illustration({ kind, large, name }: { kind: string; large?: boolean; name?: string }) {
  const spec = sprite(kind)
  const isSymbol = symbols.includes(kind)
  const index = (isSymbol ? symbols : pictures).indexOf(kind)
  const source = spec ? art[spec.source] : isSymbol ? art.icons : art.sheet
  const cols = isSymbol ? 4 : 3
  if (!source || (!spec && index < 0)) {
    const stamp =
      name?.slice(0, 1) || stamps[kind] || stamps[kind.replace(/^senior/, '')] || (spec ? '掌' : kind.slice(0, 1))
    return (
      <View className='ql-seal'>
        <Text>{stamp}</Text>
      </View>
    )
  }
  return (
    <View
      className={large ? 'ql-picture ql-large' : 'ql-picture'}
      style={{
        ...background(source),
        backgroundSize: spec?.size || cols * 100 + '% 200%',
        backgroundPosition:
          spec?.position || ((index % cols) * 100) / (cols - 1) + '% ' + (index >= cols ? 100 : 0) + '%',
      }}
    />
  )
}

export function Status({ game }: { game: Game }) {
  const mark = game.version === 2 ? getProgress(game) : null
  const milestone =
    mark && mark.nextTitle && Number.isFinite(mark.nextYear)
      ? mark.nextYear > game.year
        ? '距' + mark.nextTitle + ' ' + (mark.nextYear - game.year) + ' 年'
        : mark.nextTitle
      : ''
  return (
    <View className='ql-status'>
      <View className='ql-line'>
        <Text className='ql-gold'>{game.year ? '已执掌 ' + game.year + ' 年' : '初掌山门'}</Text>
        <Text className='ql-fine'>{mark ? milestone : '旧卷 · 十年重审'}</Text>
      </View>
      <View className='ql-lifetimes'>
        <View className='ql-lifetime'>
          <Text>掌门寿元</Text>
          <Text className={game.life <= 5 ? 'ql-number ql-low' : 'ql-number'}>{game.life}</Text>
          <Text>年</Text>
        </View>
        <View className='ql-lifetime ql-divider'>
          <Text>宗门香火</Text>
          <Text className={game.legacy <= 5 ? 'ql-number ql-low' : 'ql-number'}>{game.legacy}</Text>
          <Text>年</Text>
        </View>
      </View>
      <View className='ql-line ql-resources'>
        {resources.map((key) => (
          <View key={key} className='ql-pair'>
            <Text>{labels[key]}</Text>
            <Text className={game[key] <= 10 ? 'ql-score ql-low' : 'ql-score'}>{game[key]}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

export function ChangesView({ change, game }: { change?: Changes; game?: Game }) {
  const items = formatChanges(change).sort((a, b) => Number(!!a.unit) - Number(!!b.unit))
  if (!items.length) return null
  return (
    <View className={game ? 'ql-ledger' : 'ql-deltas'}>
      {items.map(({ key, value, unit }) => {
        const diff = (value > 0 ? '+' : '') + value
        const tone = value > 0 ? 'ql-gain' : 'ql-cost'
        return game ? (
          <View className='ql-ledger-row' key={key}>
            <Text>{labels[key]}</Text>
            <Text className='ql-faded'>
              {game[key] - value}
              {unit}
            </Text>
            <Text className='ql-faded'>→</Text>
            <Text className='ql-strong'>
              {game[key]}
              {unit}
            </Text>
            <Text className={tone}>{diff}</Text>
          </View>
        ) : (
          <Text key={key} className={tone}>
            {labels[key]} {diff}
            {unit}
          </Text>
        )
      })}
    </View>
  )
}

export function Pick({ option, onPick, compact }: { option: Option; onPick: () => void; compact?: boolean }) {
  const lock = option.disabled
  return (
    <Button
      variant='outline'
      className={'ql-choice' + (lock ? ' ql-inactive' : '')}
      disabled={!!lock}
      onClick={lock ? undefined : onPick}
    >
      <View className='ql-column'>
        <View className='ql-line'>
          <Text className='ql-strong'>{option.label}</Text>
          {!!option.years && <Text className='ql-fine'>{option.years} 年</Text>}
        </View>
        {!compact && !!option.text && <Text className='ql-fine'>{option.text}</Text>}
        {!lock && !!option.failureChange && <Text className='ql-fine'>成功时</Text>}
        <ChangesView change={option.change} />
        {!lock && !!option.failureChange && (
          <>
            <Text className='ql-fine'>失败时</Text>
            <ChangesView change={option.failureChange} />
          </>
        )}
        {lock || !!option.warning ? (
          <Text className='ql-cost ql-fine'>
            {lock ? (typeof lock === 'string' ? lock : '财库不足') : option.warning}
          </Text>
        ) : null}
      </View>
      {!lock && <Text className='ql-arrow'>›</Text>}
    </Button>
  )
}

export function Journal({ entries }: { entries?: Decision[] }) {
  const [limit, setLimit] = useState(5)
  if (!entries?.length) return <Text className='ql-note'>初登山门，等你写下第一笔。</Text>
  return (
    <View className='ql-journal'>
      <View className='ql-line'>
        <Text className='ql-strong'>本局手札</Text>
        <Text className='ql-fine'>共 {entries.length} 笔</Text>
      </View>
      {entries
        .slice(-limit)
        .reverse()
        .map(({ year, title, label }, index) => (
          <View className='ql-row' key={entries.length - index}>
            <Text className='ql-year'>{year ? year + ' 年' : '接印'}</Text>
            <View className='ql-column'>
              <Text className='ql-fine'>{title}</Text>
              <Text className='ql-copy'>{label}</Text>
            </View>
          </View>
        ))}
      {entries.length > 5 && (
        <Button
          className='ql-link'
          variant='ghost'
          onClick={() => setLimit(limit >= entries.length ? 5 : limit + 10)}
        >
          {limit >= entries.length ? '收起旧事' : '再看前 ' + Math.min(10, entries.length - limit) + ' 笔'}
        </Button>
      )}
    </View>
  )
}

export function Situation({ game }: { game: Game }) {
  return (
    <View className='ql-inset'>
      <Text className='ql-strong'>
        {startAge + game.year} 岁 · {realms[game.realm]} · 在位 {game.year} 年
      </Text>
      <Text className='ql-copy'>
        寿元 {game.life} 年 · 香火 {game.legacy} 年
      </Text>
      <Text className='ql-copy'>
        继承人 · {heirName(game)}
        {game.heir && game.heirValid === false ? '（暂不能接任）' : ''}
      </Text>
      {game.flags.blackDebt && !game.flags.returnedDebt ? (
        <Text className='ql-cost ql-fine'>
          尚有未了债契{game.debtDue != null ? ' · 第 ' + game.debtDue + ' 年到期' : ''}
        </Text>
      ) : null}
      {game.flags?.luoxia ? <Text className='ql-fine'>与落霞宗有盟约</Text> : null}
      {game.pending ? (
        <Text className='ql-fine'>
          {game.pending.label} · 还需 {game.pending.remaining} 年
        </Text>
      ) : null}
    </View>
  )
}

type PeopleProps = {
  game: Game
  past: boolean
  teaching: boolean
  selected: string
  onSelect: (id: string) => void
  onTab: (past: boolean) => void
  onTeach: (person: Person, plan: Action) => void
  onNominate: (id: string) => void
  onRetire: () => void
}

function Training({ person }: { person: Person }) {
  return (
    <View className='ql-progress'>
      {[1, 2, 3].map((n) => (
        <View key={n} className={person.progress >= n ? 'ql-diamond ql-taught' : 'ql-diamond'} />
      ))}
    </View>
  )
}

export function People(props: PeopleProps) {
  const { game, teaching, past, selected, onSelect, onTab } = props
  const roster = getRoster(game)
  const members = past ? roster.past : roster.active
  const person = members.find((p) => p.id === selected)
  if (person) return <PersonDetail {...props} person={person} />
  return (
    <>
      <View className='ql-line'>
        <Text className='ql-title'>{teaching ? '指点弟子' : '门人册'}</Text>
        <Text className='ql-fine'>第 {game.year} 年</Text>
      </View>
      {teaching ? (
        <Text className='ql-fine'>选择门人，查看指点所需年数。</Text>
      ) : (
        <View className='ql-line ql-tabs'>
          <Button
            className={'ql-tag' + (!past ? ' ql-tag-active' : '')}
            variant='outline'
            onClick={() => onTab(false)}
          >
            在宗 · {roster.active.length}
          </Button>
          <Button
            className={'ql-tag' + (past ? ' ql-tag-active' : '')}
            variant='outline'
            onClick={() => onTab(true)}
          >
            旧人 · {roster.past.length}
          </Button>
        </View>
      )}
      {!members.length && (
        <Text className='ql-note'>
          {past
            ? '离宗、出师和离世的门人会留在这里。'
            : game.outcome || game.flags.soloSince != null
              ? '山中已无门人，往事可在旧人中查看。'
              : '暂无在宗门人，可开山收徒。'}
        </Text>
      )}
      <View className='ql-roster'>
        {members.map((p) => {
          const seal = p.id === game.heir ? p.status : p.eligible ? '可立' : ''
          const near = p.remaining != null && p.remaining <= 10 && p.present
          return (
            <Button className='ql-action ql-person' variant='outline' key={p.id} onClick={() => onSelect(p.id)}>
              <View className='ql-bust'>
                <Illustration kind={p.portrait} name={p.name} large />
                {!!seal && <Text className='ql-badge'>{seal}</Text>}
              </View>
              <View className='ql-line'>
                <Text className='ql-subtitle'>{p.name}</Text>
                <Text className={near ? 'ql-fine ql-cost' : 'ql-fine'}>
                  {!p.present ? p.status : near ? '余寿 ' + p.remaining + ' 年' : p.age + ' 岁'}
                </Text>
              </View>
              <View className='ql-line'>
                <Text className='ql-fine'>{p.stage}</Text>
                <Training person={p} />
              </View>
            </Button>
          )
        })}
      </View>
    </>
  )
}

function PersonDetail({ game, person: p, onTeach, onNominate, onRetire }: PeopleProps & { person: Person }) {
  const lesson = getLesson(game, p)
  const heir = game.heir === p.id
  const hand = heir && game.heirValid
  const canName = !heir && p.eligible
  const metrics = [
    [!p.alive ? '终年' : p.present ? '年岁' : '离宗时', p.age + ' 岁'],
    ['余寿', p.remaining == null ? '未详' : p.remaining + ' 年'],
    ['资质', p.root],
    ['性情', p.trait],
  ]
  return (
    <>
      <View className='ql-line ql-bio'>
        <View className='ql-column'>
          <Text className='ql-eyebrow'>青岚宗 · {p.role}</Text>
          <Text className='ql-title'>{p.name}</Text>
          <Text className='ql-rank'>{p.stage}</Text>
        </View>
        <Illustration kind={p.portrait} name={p.name} large />
      </View>
      <View className='ql-line ql-traits'>
        {metrics.map(([k, v]) => (
          <View className='ql-center' key={k}>
            <Text className='ql-fine'>{k}</Text>
            <Text className='ql-strong'>{v}</Text>
          </View>
        ))}
      </View>
      <Text className='ql-copy'>{p.bio}</Text>
      <View className='ql-inset'>
        <View className='ql-line'>
          <Text className='ql-strong'>亲授 {p.progress} / 3</Text>
          <Training person={p} />
        </View>
        <Text className='ql-fine'>{p.succession}</Text>
      </View>
      {lesson ? (
        <>
          {p.progress === 3 && <Text className='ql-fine'>{lesson.text}</Text>}
          <View className='ql-line'>
            <Text className='ql-fine'>指点</Text>
            <ChangesView change={lesson.change} />
          </View>
          {!!lesson.warning && <Text className='ql-fine ql-cost'>{lesson.warning}</Text>}
          <View className='ql-line ql-commands'>
            <Button
              className={hand || canName ? 'ql-secondary' : 'ql-primary'}
              variant={hand || canName ? 'outline' : undefined}
              onClick={() => onTeach(p, lesson)}
            >
              {lesson.label} · {lesson.years} 年
            </Button>
            {hand ? (
              <Button className='ql-primary' onClick={onRetire}>
                正式交印
              </Button>
            ) : null}
            {canName ? (
              <Button className='ql-primary' onClick={() => onNominate(p.id)}>
                {game.heir ? '商议改立' : '立为首徒'}
              </Button>
            ) : null}
          </View>
        </>
      ) : null}
      <Text className='ql-subtitle'>门中纪事</Text>
      {!p.history.length && <Text className='ql-fine'>旧卷未载。</Text>}
      {p.history
        .slice()
        .reverse()
        .map((row, i) => (
          <View className='ql-row' key={i}>
            <Text className='ql-year'>{row.year ? '第 ' + row.year + ' 年' : '接印'}</Text>
            <Text className='ql-copy'>{row.text}</Text>
          </View>
        ))}
    </>
  )
}

function ageLabel(record: RecordEntry) {
  const { reason, endingId } = record.outcome
  if (reason === 'possession' || endingId === 'body-borrower') return '夺舍时'
  if (reason === 'returnMaster') return '归印时'
  if (reason === 'retire') return '交印时'
  if (reason === 'ascend' || reason === 'ascendAll') return '飞升时'
  if (reason === 'life' || reason === 'thunderDeath' || record.life === 0) return '掌门终年'
  return '掌门时年'
}

export function EndingView({
  ending,
  record,
  shared,
}: {
  ending: { group: string; title: string; titleOfMaster: string; text: string }
  record?: RecordEntry
  shared?: boolean
}) {
  const result = record?.outcome
  const latest = record?.latest
  const [expanded, setExpanded] = useState(false)
  return (
    <>
      <View className='ql-line'>
        <View className='ql-column'>
          <Text className='ql-eyebrow'>{ending.group}</Text>
          <Text className='ql-title'>{ending.title}</Text>
          <Text className='ql-rank'>{ending.titleOfMaster}</Text>
        </View>
        <Illustration
          kind={(record && faceOf(record, record.heir)) || record?.sect || '仙鹤'}
          name={record?.heir ? heirName(record) : undefined}
          large
        />
      </View>
      {latest ? (
        <View className='ql-inset'>
          <Text className='ql-strong'>共达成 {record.count} 次 · 最近一局</Text>
          <Text className='ql-copy'>
            {sects.find((s) => s.id === latest.sect)?.title} · 执掌 {latest.year} 年 · {realms[latest.realm]}
          </Text>
          <Text className='ql-fine'>
            {ageLabel(latest)} {latest.outcome.age} 岁 · 宗门预计续存 {latest.outcome.legacy} 年
          </Text>
        </View>
      ) : null}
      {latest ? <Text className='ql-eyebrow'>首次达成 · 原卷与手札</Text> : null}
      {result ? (
        <View className='ql-facts'>
          <View className='ql-center'>
            <Text className='ql-fine'>{ageLabel(record)}</Text>
            <Text className='ql-strong'>{result.age} 岁</Text>
          </View>
          <View className='ql-center'>
            <Text className='ql-fine'>预计续存</Text>
            <Text className='ql-strong'>{result.legacy} 年</Text>
          </View>
          <View className='ql-center'>
            <Text className='ql-fine'>继承人</Text>
            <Text className='ql-strong'>{heirName(record)}</Text>
          </View>
        </View>
      ) : null}
      <Text className='ql-copy'>{ending.text}</Text>
      {result ? (
        <Text className='ql-note'>
          {outcomeReasons[result.reason] || '功成身退'}
          {record.year != null ? ' · 执掌 ' + record.year + ' 年' : ''}
          {record.realm != null ? ' · ' + realms[record.realm] : ''}
        </Text>
      ) : null}
      {result?.total != null && (
        <View className='ql-inset'>
          <Button className='ql-link' variant='ghost' onClick={() => setExpanded(!expanded)}>
            后世推演 · 自接印起共 {result.total} 年 · {expanded ? '收起' : '展开'}
          </Button>
          {expanded
            ? result.details?.map(({ label, years }, index) => (
                <View className='ql-line' key={index}>
                  <Text className='ql-copy'>{label}</Text>
                  <Text className={years < 0 ? 'ql-cost' : 'ql-gain'}>
                    {years > 0 ? '+' : ''}
                    {years} 年
                  </Text>
                </View>
              ))
            : null}
        </View>
      )}
      {shared ? <Text className='ql-note'>这是他人分享的结局，未计入你的图鉴。</Text> : null}
    </>
  )
}
