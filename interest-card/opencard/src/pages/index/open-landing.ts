import { navigateToMiniProgram } from '@open-dy/vibecoding-sdk-opencard/runtime/opencard'

// prepare-interest-card.mjs replaces this placeholder when QINGLAN_CARD_APP_ID is set.
export const landingAppId = 'YOUR_DOUYIN_APP_ID'

export function openLanding(taro: openCardTaro, path: string) {
  return navigateToMiniProgram(taro, { path })
}
