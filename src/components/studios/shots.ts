// The /studios hero, captured from the real app by mirall-docs-rig (scene 05-studios) in the
// dark theme: the whole 1440×900 window at 2560×1600, with a 1080×675 copy for small screens.
// The copy is the same frame scaled: the space needs the app's full minimum window height, so a
// smaller window would show no more of it, only less.

import heroDesktop from '../../assets/studios/hero-space-desktop.webp?w=1152;1600;2304;2560&format=webp&as=srcset'
import heroDesktopSrc from '../../assets/studios/hero-space-desktop.webp?w=1600&format=webp'
import heroSmall from '../../assets/studios/hero-space-mobile-wide.webp?w=540;810;1080&format=webp&as=srcset'

export const HERO = { desktop: heroDesktop, desktopSrc: heroDesktopSrc, small: heroSmall }
