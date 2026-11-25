/**
 * Mob affiché sur la carte (D-06 étape 5), extrait de SkillCard.jsx : avec son aura (MobWithAura) ou en image
 * simple (recul quand il est touché, tremblement et couleur quand le boss se soigne), et les chiffres de dégâts.
 */
import SafeImage from '../../ui/SafeImage';
import MobWithAura from '../../ui/MobWithAura';

// Classes de l'image du mob : texte gardé à l'identique (espaces compris), le DOM ne change pas.
const mobImageClass = (isHit, bossHealing) => `
                                    relative z-10
                                    max-w-full max-h-full
                                    object-contain drop-shadow-[4px_4px_0_rgba(0,0,0,0.5)] transition-transform duration-100 
                                    ${isHit ? 'animate-knockback' : bossHealing ? 'animate-shake' : 'animate-bob'} 
                                    ${bossHealing ? 'brightness-150 hue-rotate-90' : ''}
                                `;

const DamageNumber = ({ dmg }) => (
    <div
        className="absolute text-5xl font-bold text-red-500 animate-bounce pointer-events-none whitespace-nowrap"
        style={{
            left: `calc(50% + ${dmg.x}px)`,
            top: `calc(50% + ${dmg.y}px)`,
            textShadow: '2px 2px 0 #000',
        }}
    >
        -{dmg.val}
    </div>
);

const CardMob = ({ mobSrc, displayName, displayNameWithAura, mobAura, isHit, bossHealing, damageNumbers }) => (
    <div className="relative z-10 flex items-center justify-center h-full max-h-[200px] w-full">
        {/* MobWithAura quand le mob a une aura (au carrousel comme en combat) */}
        {mobAura ? (
            <MobWithAura
                mobSrc={mobSrc}
                aura={mobAura}
                displayName={displayNameWithAura}
                size="100%"
                isHit={isHit}
                bossHealing={bossHealing}
            />
        ) : (
            <SafeImage key={displayName} src={mobSrc} alt={displayName} className={mobImageClass(isHit, bossHealing)} />
        )}
        {damageNumbers.map((dmg) => (
            <DamageNumber key={dmg.id} dmg={dmg} />
        ))}
    </div>
);

export default CardMob;
