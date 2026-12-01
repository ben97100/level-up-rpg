/**
 * Centre de l'écran principal : logo du thème, titre, flèches et carrousel des cartes.
 * D-05 étape 11 : extrait de App.jsx.
 */
import SafeImage from '../ui/SafeImage';
import SkillCarousel from './SkillCarousel';
import { useT } from '../../i18n/useT';

// Flèche en forme de parenthèse, avec un dégradé qui s'efface vers le centre.
// label : nom traduit lu par les lecteurs d'écran (accessibilité).
const CHEVRONS = {
    left: { gradient: 'to right', path: 'M 50 25 Q 15 225 50 425', label: 'a11y.previousSkill' },
    right: { gradient: 'to left', path: 'M 10 25 Q 45 225 10 425', label: 'a11y.nextSkill' },
};

const Chevron = ({ side, onClick, t }) => (
    <button
        onClick={onClick}
        aria-label={t(CHEVRONS[side].label)}
        title={t(CHEVRONS[side].label)}
        className={`flex absolute ${side}-0 z-30 items-center justify-center h-full`}
        style={{
            background: `linear-gradient(${CHEVRONS[side].gradient}, rgba(100, 100, 100, 0.6), transparent)`,
            width: '80px',
            padding: '0',
        }}
    >
        <svg
            width="60"
            height="450"
            viewBox="0 0 60 450"
            className={`animate-chevron-${side}`}
            style={{ opacity: 0.8 }}
        >
            <path
                d={CHEVRONS[side].path}
                stroke="rgba(150, 150, 150, 0.9)"
                strokeWidth="8"
                fill="none"
                strokeLinecap="round"
            />
        </svg>
    </button>
);

const MainScreen = ({ logo, carousel, game }) => {
    const t = useT();
    return (
        <main className="flex-1 relative flex flex-col items-center justify-center w-full">
            <div className="z-10 relative mb-[-30px] md:mb-[-50px] pointer-events-none opacity-90">
                <SafeImage
                    src={logo}
                    fallbackSrc="https://placehold.co/800x300/333/FFD700?text=LOGO+PLACEHOLDER&font=monsterrat"
                    alt={t('main.logoAlt')}
                    className="w-[480px] md:w-[720px] lg:w-[960px] object-contain drop-shadow-2xl"
                />
            </div>
            <h1
                className="text-9xl text-yellow-400 tracking-widest uppercase mt-[-20px] mb-[95px] z-20 relative drop-shadow-[4px_4px_0_#000]"
                style={{ textShadow: '6px 6px 0 #000' }}
            >
                {t('main.title')}
            </h1>
            <Chevron side="left" onClick={carousel.previous} t={t} />
            <Chevron side="right" onClick={carousel.next} t={t} />
            <SkillCarousel carousel={carousel} game={game} />
        </main>
    );
};

export default MainScreen;
