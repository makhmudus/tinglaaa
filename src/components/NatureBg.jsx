export default function NatureBg({ scene }) {
  return (
    <div className="nature-bg" aria-hidden="true">
      <svg className={`scene ${scene === 'forest' ? 'is-on' : ''}`} viewBox="0 0 390 720" preserveAspectRatio="xMidYMid slice">
        <rect width="390" height="720" fill="#163222" />
        <rect width="390" height="260" fill="#2f6a40" />
        <circle cx="308" cy="72" r="36" fill="#e4f0b4" />
        <path d="M0 240 C80 190 140 250 210 214 C280 180 330 240 390 206 L390 720 L0 720 Z" fill="#245233" />
        <path d="M0 330 C90 286 160 350 240 308 C310 276 350 330 390 300 L390 720 L0 720 Z" fill="#1a4028" />
        <path d="M28 720 L68 400 L108 720 Z" fill="#102818" />
        <path d="M118 720 L162 360 L206 720 Z" fill="#0d2214" />
        <path d="M228 720 L274 388 L320 720 Z" fill="#122c1c" />
      </svg>
      <svg className={`scene ${scene === 'lake' ? 'is-on' : ''}`} viewBox="0 0 390 720" preserveAspectRatio="xMidYMid slice">
        <rect width="390" height="720" fill="#7ebfd4" />
        <rect width="390" height="230" fill="#c5e7f2" />
        <circle cx="72" cy="68" r="30" fill="#ffe9a0" />
        <path d="M0 240 L78 138 L140 220 L214 108 L286 214 L350 132 L390 198 L390 290 L0 290 Z" fill="#5a8ea4" />
        <rect y="318" width="390" height="402" fill="#2a6f8a" />
        <ellipse cx="110" cy="420" rx="90" ry="11" fill="#9ad0e0" />
        <ellipse cx="250" cy="500" rx="120" ry="13" fill="#86c2d4" />
        <path d="M0 640 C90 608 170 668 260 628 C330 600 360 640 390 622 L390 720 L0 720 Z" fill="#1f5164" />
      </svg>
      <svg className={`scene ${scene === 'dawn' ? 'is-on' : ''}`} viewBox="0 0 390 720" preserveAspectRatio="xMidYMid slice">
        <rect width="390" height="720" fill="#f0a878" />
        <rect width="390" height="250" fill="#ffd0a8" />
        <circle cx="196" cy="150" r="50" fill="#ffe7a0" />
        <path d="M0 290 L86 176 L156 270 L236 138 L318 262 L390 168 L390 350 L0 350 Z" fill="#8a5a86" />
        <path d="M0 430 C96 386 176 456 266 406 C326 376 362 426 390 406 L390 720 L0 720 Z" fill="#3a2c50" />
      </svg>
      <svg className={`scene ${scene === 'desert' ? 'is-on' : ''}`} viewBox="0 0 390 720" preserveAspectRatio="xMidYMid slice">
        <rect width="390" height="720" fill="#ef9a48" />
        <rect width="390" height="230" fill="#ffd08a" />
        <circle cx="304" cy="80" r="42" fill="#fff0b0" />
        <path d="M0 270 C86 228 148 292 228 242 C298 206 346 262 390 232 L390 720 L0 720 Z" fill="#e08a3c" />
        <path d="M0 496 C104 446 196 526 286 466 C336 436 372 486 390 470 L390 720 L0 720 Z" fill="#a85224" />
        <path d="M46 720 L62 418 L78 720 Z" fill="#6a381c" />
      </svg>
      <svg className={`scene ${scene === 'meadow' ? 'is-on' : ''}`} viewBox="0 0 390 720" preserveAspectRatio="xMidYMid slice">
        <rect width="390" height="720" fill="#c6e08a" />
        <rect width="390" height="220" fill="#e4f4b8" />
        <circle cx="84" cy="68" r="32" fill="#fff2a8" />
        <path d="M0 240 C84 198 156 260 236 210 C306 174 354 232 390 206 L390 720 L0 720 Z" fill="#9ccc5c" />
        <path d="M0 496 C104 456 196 526 286 476 C336 450 372 496 390 482 L390 720 L0 720 Z" fill="#5a8e34" />
        <circle cx="68" cy="556" r="8" fill="#f0cc4e" />
        <circle cx="248" cy="576" r="8" fill="#f0cc4e" />
      </svg>
    </div>
  )
}
