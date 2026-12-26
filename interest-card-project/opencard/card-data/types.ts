export interface CardSect {
  id: string
  title: string
  changes: { label: string; value: number }[]
}

export interface CardData {
  contractVersion: string
  displayMode: string
  views: {
    initial: {
      prompt: string
      situation: string
      scene?: string
      sheet?: string
      singleRow?: boolean
      options: CardSect[]
    }
  }
}

export interface DyCardApiResponse {
  success: boolean
  data: string
}
