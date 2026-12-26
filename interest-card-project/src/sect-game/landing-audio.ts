import Taro from '@tarojs/taro'

export const landingBgmUrl = 'https://lf-aihub.douyinvod.com/obj/developer/card_7723508514701724443_ext/da5bfdf9c755.mp3'

type AudioError = { errCode?: number; errMsg?: string }

export type LandingBgm = {
  src: string
  loop: boolean
  volume: number
  obeyMuteSwitch: boolean
  play: () => unknown
  pause: () => void
  destroy: () => void
  onCanplay?: (callback: () => void) => void
  onError?: (callback: (error: AudioError) => void) => void
}

type TaroWithAudio = typeof Taro & {
  createInnerAudioContext?: () => LandingBgm
}

export function createLandingBgm(onError?: (error: AudioError) => void): LandingBgm | null {
  const api = Taro as TaroWithAudio
  if (typeof api.createInnerAudioContext !== 'function') return null
  const audio = api.createInnerAudioContext()
  audio.src = landingBgmUrl
  audio.loop = true
  audio.volume = 0.24
  audio.obeyMuteSwitch = false
  if (onError) audio.onError?.(onError)
  return audio
}
