# Planning Guide

A classic block-breaking game where players control a paddle to bounce a ball and destroy colorful blocks, combining nostalgic arcade action with modern visual polish.

**Experience Qualities**: 
1. **Energetic** - Fast-paced gameplay with satisfying visual feedback that keeps players engaged and alert
2. **Precise** - Responsive controls that give players exact control over paddle movement and strategic ball bouncing
3. **Addictive** - Progressive difficulty with score tracking that encourages "one more try" gameplay

**Complexity Level**: Light Application (multiple features with basic state)
This is a single-screen game with multiple interactive features including game state management, collision detection, scoring, and lives tracking, making it more than a micro tool but not requiring multiple views.

## Essential Features

**Paddle Control**
- Functionality: Horizontal paddle movement at the bottom of the screen
- Purpose: Primary input mechanism for player to control ball trajectory
- Trigger: Mouse/touch movement or keyboard arrow keys
- Progression: User moves mouse/keys → Paddle follows position → Ball bounces off paddle at angle based on hit position
- Success criteria: Paddle responds instantly to input with smooth movement within screen bounds

**Ball Physics**
- Functionality: Ball bounces off walls, paddle, and blocks with realistic physics
- Purpose: Core gameplay mechanic that creates strategic depth
- Trigger: Game starts or ball is served from paddle
- Progression: Ball launches → Travels in direction → Collides with objects → Bounces at appropriate angle → Continues until out of bounds or all blocks cleared
- Success criteria: Ball bounces feel natural with consistent physics, speed increases gradually

**Block Breaking**
- Functionality: Grid of colored blocks that disappear when hit by ball
- Purpose: Main objective and score source
- Trigger: Ball collides with block
- Progression: Ball hits block → Block disappears with animation → Score increases → Check for level completion
- Success criteria: All blocks can be destroyed, collision detection is accurate, different block colors award different points

**Lives System**
- Functionality: Player has 3 lives, loses one when ball goes below paddle
- Purpose: Adds tension and failure state to gameplay
- Trigger: Ball exits bottom of play area
- Progression: Ball goes below paddle → Life lost → Ball respawns on paddle → Player launches again or game over
- Success criteria: Lives counter updates correctly, game ends appropriately when lives reach zero

**Score Tracking**
- Functionality: Points accumulate for each block destroyed
- Purpose: Provides feedback and motivation for continued play
- Trigger: Block is destroyed
- Progression: Block destroyed → Points added based on block color → Score updates on screen → High score saved
- Success criteria: Score persists between games, displays prominently during gameplay

**Audio System**
- Functionality: Background music and sound effects for game events
- Purpose: Enhances immersion and provides auditory feedback for actions
- Trigger: Game starts (background music), collisions, victories, and losses (sound effects)
- Progression: Player starts game → Background music plays → Ball collisions trigger appropriate sounds → Win/lose plays distinct audio
- Success criteria: All sounds synthesized in real-time, mute toggle persists preference, audio stops when paused

**Power-Up System**
- Functionality: Special power-ups drop from certain blocks when destroyed
- Purpose: Adds variety and strategic depth to gameplay with temporary modifiers
- Trigger: Breaking blocks that contain power-ups (15% base chance, increases 2% per level up to 30%)
- Progression: Block with power-up destroyed → Power-up capsule falls → Player catches with paddle → Effect activates with notification
- Success criteria: Five power-up types work correctly, effects are temporary, visual feedback is clear
- Power-Up Types:
  - **Multi-Ball** (●●●): Spawns 2 additional balls from the current ball position
  - **Expand Paddle** (◄═►): Increases paddle width by 50% for 10 seconds
  - **Shrink Paddle** (◄─►): Decreases paddle width by 40% for 8 seconds
  - **Speed Up** (►►): Increases ball speed by 30% permanently
  - **Slow Down** (◄◄): Decreases ball speed by 30% permanently

**Progressive Level System**
- Functionality: Multiple levels with increasing difficulty and unique block patterns
- Purpose: Provides long-term progression and variety to maintain player engagement
- Trigger: Clearing all blocks in current level
- Progression: All blocks cleared → Level complete screen → Player continues → New level loads with different pattern and increased difficulty
- Success criteria: 10 unique block patterns cycling throughout levels, difficulty scales smoothly, level counter persists as high score
- Difficulty Scaling:
  - **Ball Speed**: Increases by 0.3 per level (capped at +3.0)
  - **Block Rows**: Starts at 6, increases by 1 every 3 levels (capped at 8)
  - **Points per Block**: Bonus +5 points per block for each level completed
  - **Power-Up Frequency**: Increases by 2% per level (15% base, capped at 30%)
  - **Life Bonus**: +1 life (capped at 3) when completing each level
- Block Patterns:
  - Level 1: Full grid (classic)
  - Level 2: Checkerboard pattern
  - Level 3: Vertical stripes
  - Level 4: Horizontal stripes
  - Level 5: Frame/border pattern
  - Level 6: Triangle expanding down
  - Level 7: Triangle expanding up
  - Level 8: Plus sign pattern
  - Level 9: Ring/donut pattern
  - Level 10: Dense alternating pattern
  - Levels 11+: Patterns repeat with increased difficulty

## Edge Case Handling

- **Ball stuck in loop**: If ball bounces in repetitive pattern for 10+ seconds, add slight random angle variation
- **Paddle edge hits**: Ball hitting paddle corners bounces at sharper angles for strategic play
- **Multiple rapid collisions**: Ensure only one collision processed per block per bounce to prevent scoring glitches
- **Window resize**: Pause game and scale play area proportionally to maintain aspect ratio
- **Fast ball speed**: Cap maximum ball speed to keep game playable even at high levels
- **Multiple balls**: When multiple balls are active, only lose life when all balls are lost; extra balls can be removed independently
- **Power-up stacking**: Paddle size changes can stack temporarily; speed changes are cumulative
- **Power-up at game end**: Power-ups disappear when game ends or is reset
- **Level progression with no lives**: Game ends and resets to level 1 when all lives are lost
- **High level tracking**: Both high score and highest level reached are persisted separately

## Design Direction

The design should evoke nostalgic arcade energy with a modern neon aesthetic - vibrant glowing colors against dark backgrounds, smooth animations, and satisfying particle effects that make every collision feel impactful and rewarding.

## Color Selection

Neon cyberpunk arcade aesthetic with electric colors that pop against a deep space background.

- **Primary Color**: Deep space navy (oklch(0.15 0.02 250)) - Creates immersive dark backdrop that makes neon elements glow
- **Secondary Colors**: Electric cyan (oklch(0.7 0.15 200)) for paddle and UI chrome, providing high-tech feel
- **Accent Color**: Hot pink (oklch(0.65 0.25 350)) for primary actions and score highlights, commanding attention
- **Block Colors**: 
  - Top tier (50pts): Neon yellow (oklch(0.85 0.18 95))
  - Mid tier (30pts): Electric purple (oklch(0.6 0.22 300))
  - Low tier (10pts): Cyber green (oklch(0.75 0.20 140))
- **Foreground/Background Pairings**: 
  - Primary (Deep navy #0A0E27): Cyan text (#5DD9FF) - Ratio 8.2:1 ✓
  - Paddle (Cyan #5DD9FF): Navy text (#0A0E27) - Ratio 8.2:1 ✓
  - Accent (Hot pink #FF3D9A): White text (#FFFFFF) - Ratio 5.1:1 ✓

## Font Selection

A bold, geometric display font that channels retro arcade aesthetics while maintaining modern clarity and readability.

- **Typographic Hierarchy**: 
  - Score Display: Space Grotesk Bold/48px/tight tracking for prominent screen presence
  - Lives Counter: Space Grotesk Semibold/24px/normal tracking
  - Game Over/Win Text: Space Grotesk Bold/64px/extra-tight tracking with text-stroke effect
  - UI Labels: Space Grotesk Medium/16px/normal tracking

## Animations

Animations should enhance the arcade feel with snappy, high-energy transitions - blocks should explode with particle effects, the ball should have a subtle motion trail, score popups should bounce in with elastic easing, and the paddle should have a subtle glow pulse. Game state transitions (start, pause, game over) use quick fades with scale effects. Audio feedback complements visual animations with synthesized retro game sounds.

## Component Selection

- **Components**: Card for game over/win/level complete overlay dialogs, Button for restart/start/next level actions with neon glow effect, Progress for lives display as visual hearts
- **Customizations**: Custom Canvas component for game rendering, custom particle system for block destruction effects, animated score popup component, power-up notification overlay with animated entrance/exit, level indicator with badge styling
- **States**: Buttons have hover state with increased glow intensity and scale (1.05x), active state with reduced glow; paddle has subtle shadow glow that intensifies with movement; mute button toggles between speaker icons; power-ups have glowing boxes that pulse while falling; level complete screen has spring animation on icon
- **Icon Selection**: Heart (filled/outline) for lives, Play/Pause for game controls, ArrowsClockwise for restart, Trophy for high score, SpeakerHigh/SpeakerSlash for audio toggle, Target for level indicator
- **Spacing**: Game canvas fills container with 8px padding, UI overlay elements use 16px gaps, score/level display has 24px top margin, buttons use 12px internal padding
- **Mobile**: Touch controls with invisible overlay zones (left half = move left, right half = move right), slightly larger paddle for easier control, reduced block rows for better visibility on smaller screens, level indicator stacked vertically in header
