export type Language = 'ja' | 'en'

export interface Translations {
  // Power-up names
  powerUp: {
    multiball: string
    expandPaddle: string
    shrinkPaddle: string
    speedUp: string
    slowDown: string
  }
  // UI labels
  ui: {
    score: string
    level: string
    highScore: string
    highestLevel: string
  }
  // Game states
  game: {
    ready: {
      title: string
      nextLevel: string
      instruction: string
      start: string
      levelStart: string
    }
    paused: {
      title: string
      resume: string
    }
    levelComplete: {
      title: string
      bonus: string
      score: string
      nextLevel: string
    }
    gameOver: {
      title: string
      finalLevel: string
      finalScore: string
      playAgain: string
    }
  }
}

export const translations: Record<Language, Translations> = {
  ja: {
    powerUp: {
      multiball: 'マルチボール',
      expandPaddle: 'パドル拡大',
      shrinkPaddle: 'パドル縮小',
      speedUp: 'スピードアップ',
      slowDown: 'スピードダウン',
    },
    ui: {
      score: 'スコア',
      level: 'レベル',
      highScore: 'ハイスコア',
      highestLevel: '最高レベル',
    },
    game: {
      ready: {
        title: '準備OK？',
        nextLevel: '次のレベル！',
        instruction: 'タップまたはクリックでボール発射',
        start: 'スタート',
        levelStart: 'レベル開始',
      },
      paused: {
        title: '一時停止',
        resume: '再開',
      },
      levelComplete: {
        title: 'クリア！',
        bonus: 'ライフ +1 ボーナス！',
        score: 'スコア',
        nextLevel: '次のレベル',
      },
      gameOver: {
        title: 'ゲームオーバー',
        finalLevel: '到達レベル',
        finalScore: '最終スコア',
        playAgain: 'もう一度プレイ',
      },
    },
  },
  en: {
    powerUp: {
      multiball: 'Multi-Ball',
      expandPaddle: 'Expand Paddle',
      shrinkPaddle: 'Shrink Paddle',
      speedUp: 'Speed Up',
      slowDown: 'Slow Down',
    },
    ui: {
      score: 'Score',
      level: 'Level',
      highScore: 'High Score',
      highestLevel: 'Highest Level',
    },
    game: {
      ready: {
        title: 'Ready?',
        nextLevel: 'Next Level!',
        instruction: 'Tap or click to launch ball',
        start: 'Start',
        levelStart: 'Begin Level',
      },
      paused: {
        title: 'Paused',
        resume: 'Resume',
      },
      levelComplete: {
        title: 'Cleared!',
        bonus: 'Life +1 Bonus!',
        score: 'Score',
        nextLevel: 'Next Level',
      },
      gameOver: {
        title: 'Game Over',
        finalLevel: 'Level Reached',
        finalScore: 'Final Score',
        playAgain: 'Play Again',
      },
    },
  },
}

export function getTranslations(language: Language): Translations {
  return translations[language]
}
