import { navigateToMiniProgram } from '@open-dy/vibecoding-sdk-opencard/runtime/opencard'

export function openLanding(taro: openCardTaro, path: string) {
  return navigateToMiniProgram(taro, { path })
}
