import { Pencil, Check, Heart } from 'lucide-react';
import { useT } from '../../i18n/useT';

/**
 * Partie centrale de la carte d'un profil (D-40) : « P1 NOM ❤ LV. 12 » et le crayon (profil en cours), ou le champ
 * de renommage. `rename` vient de useProfileRename.
 */
const ProfileName = ({ id, name, totalLevel, isCurrent, rename }) => {
    const t = useT();
    return (
        <div className="w-1/2 flex flex-col justify-center items-center px-4 border-r-2 border-white/20">
            {rename.isEditing ? (
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <input
                        type="text"
                        value={rename.draft}
                        onChange={(e) => rename.setDraft(e.target.value)}
                        onKeyDown={rename.onKeyDown}
                        className="bg-black text-white w-full text-2xl font-bold p-0.5 rounded border border-yellow-500 outline-none uppercase"
                        autoFocus
                    />
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            rename.save();
                        }}
                        aria-label={t('profile.saveName')}
                        className="text-green-400 hover:text-green-300"
                    >
                        <Check size={24} />
                    </button>
                </div>
            ) : (
                <div className="bg-black/50 rounded-lg px-5 py-3 border border-white/10 backdrop-blur-sm">
                    <div className="group/name flex items-center justify-center gap-2 flex-wrap">
                        <span className="text-slate-300 text-lg font-bold">{t('profile.short', { id })}</span>
                        <h3
                            className={`text-2xl font-bold uppercase truncate leading-none ${isCurrent ? 'text-yellow-100 drop-shadow-md' : 'text-white'}`}
                            style={{ fontFamily: 'sans-serif', textShadow: '2px 2px 0 #000' }}
                        >
                            {name}
                        </h3>
                        <Heart className={`fill-red-600 text-red-800 ${isCurrent ? 'animate-pulse' : ''}`} size={24} />
                        <span className="text-lg text-slate-400 uppercase tracking-wider">{t('profile.level')}</span>
                        <span className="text-2xl font-bold text-white leading-none">{totalLevel}</span>
                        {isCurrent && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    rename.start();
                                }}
                                aria-label={t('profile.rename')}
                            >
                                <Pencil
                                    size={18}
                                    className="text-slate-400 group-hover/name:text-yellow-400 transition-colors ml-1"
                                />
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProfileName;
