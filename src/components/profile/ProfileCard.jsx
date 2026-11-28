import { useState } from 'react';
import SafeImage from '../ui/SafeImage';
import ParentalVerificationModal from '../ui/ParentalVerificationModal';
import ParentStatus from './ParentStatus';
import ProfileName from './ProfileName';
import SkillStrip from './SkillStrip';
import { useProfileRename } from '../../hooks/app/useProfileRename';
import { profileCardClasses, profileCardStyle, themeBackground } from '../../domain/profileCard';

/**
 * Carte d'un profil dans les Réglages (D-40, découpée) : fond du thème, statut parent, nom et niveau, compétences.
 * Un clic choisit le profil (sauf pendant un renommage). Calculs : domain/profileCard.js ; renommage :
 * hooks/useProfileRename.js. Le contrôle parental est rendu à côté de la carte, pas dedans (un clic dans la
 * fenêtre ne doit pas choisir le profil).
 */
const ProfileCard = ({ id, name, stats, isCurrent, onSwitch, onRename, isParent, onParentVerified }) => {
    const [showParentalModal, setShowParentalModal] = useState(false);
    const rename = useProfileRename({ id, name, isCurrent, onRename });
    const themeBg = themeBackground(stats);

    const handleParentalVerified = () => {
        onParentVerified?.(id, true);
        setShowParentalModal(false);
    };

    return (
        <>
            <div
                onClick={() => !rename.isEditing && onSwitch(id)}
                className={profileCardClasses({ isCurrent, isParent })}
                style={profileCardStyle({ isCurrent, isParent })}
            >
                {themeBg && (
                    <div className="absolute inset-0">
                        <SafeImage src={themeBg} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/60"></div>
                    </div>
                )}
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/diagmonds-light.png')] opacity-10 pointer-events-none"></div>
                <div className="relative flex h-full p-2 gap-2 z-10">
                    <ParentStatus isParent={isParent} onAsk={() => setShowParentalModal(true)} />
                    <ProfileName
                        id={id}
                        name={name}
                        totalLevel={stats ? stats.totalLevel : 0}
                        isCurrent={isCurrent}
                        rename={rename}
                    />
                    <SkillStrip stats={stats} />
                </div>
            </div>
            <ParentalVerificationModal
                isOpen={showParentalModal}
                onClose={() => setShowParentalModal(false)}
                onVerified={handleParentalVerified}
            />
        </>
    );
};

export default ProfileCard;
