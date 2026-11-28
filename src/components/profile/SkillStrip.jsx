import SafeImage from '../ui/SafeImage';
import { useT } from '../../i18n/useT';
import { SKILL_STRIP, levelBadgeColors, skillLevel } from '../../domain/profileCard';

/** Une icône de la bande : grisée au niveau 1, sinon en couleur avec un badge de niveau. */
const SkillIcon = ({ skill, level }) => {
    const isUnlocked = level > 1;
    return (
        <div className="relative flex-shrink-0 w-16 h-16 group/icon">
            <div className="absolute inset-0 bg-white/5 rounded-xl border border-white/10 transform rotate-6 transition-transform group-hover/icon:rotate-0"></div>
            <div
                className={`relative z-10 w-full h-full p-2 transition-all duration-300 ${isUnlocked ? 'opacity-100' : 'opacity-20 grayscale'}`}
            >
                <SafeImage src={skill.img} className="w-full h-full object-contain drop-shadow-xl" />
                {isUnlocked && (
                    <div
                        className={`absolute -bottom-2 -right-2 bg-slate-900 text-lg font-black w-8 h-8 flex items-center justify-center rounded-full border-2 shadow-lg z-20 ${levelBadgeColors(level)}`}
                    >
                        {level}
                    </div>
                )}
            </div>
        </div>
    );
};

/** Partie droite de la carte d'un profil (D-40) : bande des compétences qui défile, avec leur niveau. */
const SkillStrip = ({ stats }) => {
    const t = useT();
    return (
        <div className="flex-1 flex flex-col min-w-0 pr-2">
            <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] text-slate-300 font-bold uppercase tracking-wider drop-shadow-md pl-2">
                    {t('profile.skills')}
                </span>
            </div>
            <div className="flex-1 bg-black/50 rounded-lg border-2 border-white/10 inner-shadow p-0 overflow-hidden backdrop-blur-sm relative flex items-center">
                <div className="flex gap-6 animate-scroll-left px-6 w-max">
                    {SKILL_STRIP.map((skill, index) => (
                        <SkillIcon key={`${skill.id}-${index}`} skill={skill} level={skillLevel(stats, skill.id)} />
                    ))}
                </div>
            </div>
        </div>
    );
};

export default SkillStrip;
