import { useEffect, useRef, useState } from 'react'
import { Button, Text, View } from '@tarojs/components'
import { useCardTaro, useLoad } from '@tarojs/taro'
import {
  extractOpenCardLoadData,
  resolveCardData,
  type CardData,
  type OpenCardLoadData,
} from '@/services/card-data'
import { openLanding } from './open-landing'
import './index.css'

export default function IndexPage() {
  const taroRef = useRef<openCardTaro>()
  const loadRef = useRef<OpenCardLoadData>()
  const isLoaded = useRef(false)
  const mounted = useRef(true)
  const booting = useRef(false)
  const started = useRef(false)
  const entryRef = useRef('')
  const navigationBusy = useRef(false)
  const [data, setData] = useState<CardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState('')
  const [opening, setOpening] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  async function loadCard() {
    const taro = taroRef.current
    if (!taro || !isLoaded.current || booting.current) return
    booting.current = true
    started.current = true
    setLoading(true)
    try {
      const payload = await resolveCardData(taro, loadRef.current)
      const options = payload?.views.initial?.options
      if (mounted.current) setData(Array.isArray(options) && options.length === 3 ? payload : null)
    } catch {
      if (mounted.current) setData(null)
    } finally {
      booting.current = false
      if (mounted.current) setLoading(false)
    }
  }

  useLoad((...args: unknown[]) => {
    loadRef.current = extractOpenCardLoadData(
      args[0] as Record<string, unknown> | undefined,
      args[1] as OpenCardLoadData | undefined,
    )
    isLoaded.current = true
    if (!started.current) void loadCard()
  })

  useCardTaro((taro) => {
    taroRef.current = taro
    if (!started.current) void loadCard()
  })

  const initial = data?.views.initial
  const selected = initial?.options.find(({ id }) => id === selectedId)

  async function continueWithSect() {
    const taro = taroRef.current
    if (!taro || navigationBusy.current) return
    navigationBusy.current = true
    setOpening(true)
    setFailed(false)
    try {
      const path = selected
        ? `pages/index/index?sect=${encodeURIComponent(selected.id)}&entry=${entryRef.current}`
        : 'pages/index/index'
      await openLanding(taro, path)
    } catch {
      setFailed(true)
    } finally {
      navigationBusy.current = false
      setOpening(false)
    }
  }

  return (
    <View className='sect-card' __lynx_timing_flag='__lynx_timing_actual_fmp'>
      {initial ? <>
        <View className='sect-card-heading'>
          <Text className='sect-card-title'>{initial.prompt}</Text>
          <Text className='sect-card-intro'>{initial.situation}</Text>
        </View>
        <View className='sect-card-options'>
          {initial.options.map(({ id, title }) => (
            <Button
              className={id === selectedId ? 'sect-card-choice sect-card-selected' : 'sect-card-choice'}
              disabled={opening}
              key={id}
              onClick={() => {
                if (id !== selectedId) entryRef.current = `${Date.now().toString(36)}-${id}`
                setSelectedId(id)
                setFailed(false)
              }}
            >
              <Text className='sect-card-choice-title'>{title}</Text>
            </Button>
          ))}
        </View>
        <View className='sect-card-result'>
          <Text className='sect-card-feedback'>
            {selected?.summary ?? '先选一门传承，看看宗门起点。'}
          </Text>
        </View>
      </> : <View className='sect-card-empty'>
        <Text className='sect-card-intro'>{loading ? '正在展开宗门簿……' : '暂时无法展开宗门簿。'}</Text>
        {!loading && <Button className='sect-card-continue' onClick={() => void loadCard()}>
          <Text className='sect-card-continue-title'>重新加载</Text>
        </Button>}
      </View>}
      {failed && <Text className='sect-card-feedback'>山门暂未开启，请再试一次。</Text>}
      <Button className='sect-card-continue' disabled={opening} onClick={() => void continueWithSect()}>
        <Text className='sect-card-continue-title'>
          {opening ? '开启山门中' : selected ? '以此开宗' : '进入青岚宗'}
        </Text>
      </Button>
    </View>
  )
}
