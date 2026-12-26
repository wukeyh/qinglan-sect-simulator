import { useEffect, useRef, useState } from 'react'
import { Button, Image, Text, View } from '@tarojs/components'
import { useCardTaro, useDidShow, useLoad, useReady } from '@tarojs/taro'
import {
  extractOpenCardLoadData,
  resolveCardData,
  type CardData,
  type OpenCardLoadData,
} from '@/services/card-data'
import { landingAppId, openLanding } from './open-landing'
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
  const preloaded = useRef(false)
  const [data, setData] = useState<CardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState('sword')
  const [opening, setOpening] = useState(false)
  const [failed, setFailed] = useState(false)

  function preloadLanding() {
    const taro = taroRef.current
    if (!taro || preloaded.current) return
    preloaded.current = true
    void taro.preloadMiniApp?.({ appList: [landingAppId] }).catch(() => {
      preloaded.current = false
    })
  }

  useReady(preloadLanding)
  useDidShow(preloadLanding)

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
      const valid = Array.isArray(options) && options.length === 3
        && options.every((item) => Array.isArray(item.changes) && item.changes.length === 2)
      if (mounted.current) setData(valid ? payload : null)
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
  const selected = initial?.options.find(({ id }) => id === selectedId) ?? initial?.options[0]

  async function continueWithSect() {
    const taro = taroRef.current
    if (!taro || !selected || navigationBusy.current) return
    navigationBusy.current = true
    setOpening(true)
    setFailed(false)
    try {
      // Preserve the same entry through retries and back-navigation.
      if (!entryRef.current) entryRef.current = `${Date.now().toString(36)}-${selected.id}`
      const path = `pages/index/index?sect=${encodeURIComponent(selected.id)}&entry=${entryRef.current}`
      await openLanding(taro, path)
    } catch {
      setFailed(true)
    } finally {
      navigationBusy.current = false
      setOpening(false)
    }
  }

  return (
    <View className='widget-root'>
      <View className='sect-card-scene' __lynx_timing_flag='__lynx_timing_actual_fmp'>
        {initial?.scene ? <Image className='sect-card-scene-image' src={initial.scene} mode='aspectFill' /> : null}
        <View className='sect-card-heading'>
          {initial && <Text className='sect-card-title'>{initial.prompt}</Text>}
          <Text className='sect-card-intro'>
            {initial?.situation ?? (loading ? '正在展开宗门簿……' : '暂时无法展开宗门簿。')}
          </Text>
        </View>
      </View>
      {initial && selected ? <View className='sect-card-footer'>
        <View className='sect-card-options'>
          {initial.options.map(({ id, title }, index) => (
            <Button className={id === selected.id ? 'sect-card-choice sect-card-selected' : 'sect-card-choice'}
              disabled={opening} key={id} onClick={() => {
                if (id !== selected.id) entryRef.current = ''
                setSelectedId(id)
                setFailed(false)
              }}>
              {initial.sheet
                ? <View className='sect-card-picture'>
                  <Image
                    className='sect-card-picture-image'
                    src={initial.sheet}
                    mode='scaleToFill'
                    style={{ transform: `translateX(-${index * 33.333333}%)` }}
                  />
                </View>
                : <View className='sect-card-seal'><Text className='sect-card-seal-text'>{id === 'beast' ? '兽' : title[0]}</Text></View>}
              <Text className='sect-card-choice-title'>{id === selected.id ? '✓ ' : ''}{title}</Text>
            </Button>
          ))}
        </View>
        <View className='sect-card-result'>
          {failed ? <Text className='sect-card-cost'>山门暂未开启，请再试一次。</Text>
            : selected.changes.map(({ label, value }) => (
              <Text className={value > 0 ? 'sect-card-gain' : 'sect-card-cost'} key={label}>
                {label} {value > 0 ? '+' : ''}{value}
              </Text>
            ))}
        </View>
        <Button className='sect-card-continue' disabled={opening} onClick={() => void continueWithSect()}>
          <Text className='sect-card-continue-title'>{opening ? '开启山门中' : `以${selected.title}立宗`}</Text>
        </Button>
      </View> : !loading && <View className='sect-card-footer'>
        <Button className='sect-card-continue' onClick={() => void loadCard()}>
          <Text className='sect-card-continue-title'>重新加载</Text>
        </Button>
      </View>}
    </View>
  )
}
