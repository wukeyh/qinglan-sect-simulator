export interface CardSect {
  id: string
  title: string
  summary: string
}

export interface CardData {
  contractVersion: string
  displayMode: string
  views: {
    initial: {
      prompt: string
      situation: string
      options: CardSect[]
    }
  }
}

export interface DyCardApiResponse {
  success: boolean
  data: string
}
