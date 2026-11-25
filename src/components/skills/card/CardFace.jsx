/**
 * Contenu de la carte (D-06 étape 6), extrait de SkillCard.jsx : cadre, gemme, haut (mob), barre de PV, bas.
 * Memory en combat (`hidesMob`) : ni mob ni PV, la grille prend toute la carte.
 */
import CardTop from './CardTop';
import HpBar from './HpBar';
import { hpPercent } from '../../../domain/cardAppearance';

const CardFace = ({ look, config, data, isBattling, hidesMob, showMobName, mob, children }) => (
    <div className={look.frameClass} style={look.frameStyle}>
        {look.showGem && (
            <div className="gem-socket">
                <div className="gem-stone" style={{}}></div>
            </div>
        )}
        <CardTop
            className={
                hidesMob ? 'hidden' : 'h-[55%] relative flex items-center justify-center overflow-hidden rounded-t-sm'
            }
            colorStyle={config.colorStyle}
            isBattling={isBattling}
            skillName={look.skillName}
            fantasyName={config.fantasyName}
            level={data.level}
            levelTextColor={look.levelTextColor}
            showMob={!hidesMob}
            mob={mob}
            showMobName={showMobName}
            mobName={look.mobName}
        />
        {!hidesMob && <HpBar percent={hpPercent(data)} />}
        <div
            className={
                hidesMob
                    ? 'h-full bg-[#3a3a3a] p-4 flex flex-col relative rounded-lg'
                    : 'flex-1 bg-[#3a3a3a] p-4 flex flex-col relative rounded-b-sm'
            }
        >
            {children}
        </div>
    </div>
);

export default CardFace;
