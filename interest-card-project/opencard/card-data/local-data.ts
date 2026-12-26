import type { CardData } from './types'

export const localCardData: CardData = {
  "contractVersion": "2",
  "displayMode": "initial",
  "views": {
    "initial": {
      "prompt": "这一世，能守青岚宗多少年？",
      "situation": "七名弟子，三十块灵石。你以何道立宗？",
      "scene": "https://lf-aihub.douyinpic.com/obj/developer/card_7723508514701724443_ext/imagex-q75/c633da5e5713.png",
      "sheet": "https://lf-aihub.douyinpic.com/obj/developer/card_7723508514701724443_ext/imagex-q75/ac574a242274.png",
      "singleRow": true,
      "options": [
        {
          "id": "sword",
          "title": "剑修",
          "changes": [
            {
              "label": "财库",
              "value": -5
            },
            {
              "label": "战力",
              "value": 10
            }
          ]
        },
        {
          "id": "pill",
          "title": "丹道",
          "changes": [
            {
              "label": "财库",
              "value": 10
            },
            {
              "label": "战力",
              "value": -5
            }
          ]
        },
        {
          "id": "beast",
          "title": "灵兽",
          "changes": [
            {
              "label": "声望",
              "value": -5
            },
            {
              "label": "人心",
              "value": 10
            }
          ]
        }
      ]
    }
  }
}
