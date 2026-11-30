/**
 * Menu des progrès : totaux, une carte par compétence (niveau, XP, badges) et la grille des succès.
 * D-48 : découpé en composants rangés dans drawers/menu/ (calculs, carte de compétence, case de succès).
 */
import React from 'react';
import { ACHIEVEMENTS } from '../../constants/achievements';
import { useT } from '../../i18n/useT';
import { menuTotals } from './menu/menuStats';
import SkillProgress from './menu/SkillProgress';
import AchievementTile from './menu/AchievementTile';

const MenuDrawer = ({ isOpen, skills, stats }) => {
    const t = useT();
    const { totalLevels, totalBadges, unlockedAchievements, totalAchievements } = menuTotals(skills, stats);

    return (
        <div
            className={`fixed h-full w-[75%] md:w-[60%] bg-[#1a1a1a]/95 backdrop-blur-md z-50 border-l-4 border-stone-600 shadow-2xl transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
            style={{ top: 0, right: 0 }}
        >
            <div className="p-6 h-full flex flex-col">
                {/* Header */}
                <div className="shrink-0 border-b-4 border-stone-600 pb-4 mb-4">
                    <h2 className="text-5xl text-yellow-400 font-bold uppercase tracking-widest mb-2 drop-shadow-md">
                        {t('menu.title')}
                    </h2>
                    <div className="flex gap-6 text-stone-400 text-2xl">
                        <p>
                            {t('menu.totalLevel')} <span className="text-white font-bold">{totalLevels}</span>
                        </p>
                        <p>
                            {t('menu.badges')} <span className="text-yellow-400 font-bold">{totalBadges}</span>
                        </p>
                        <p>
                            {t('menu.achievements')}{' '}
                            <span className="text-green-400 font-bold">
                                {unlockedAchievements}/{totalAchievements}
                            </span>
                        </p>
                    </div>
                </div>

                {/* Content Area - Single scrollable view */}
                <div className="flex-1 overflow-y-auto pr-2 scrollbar-hide">
                    {/* Skill Badges Section */}
                    <div className="grid grid-cols-2 gap-4">
                        {Object.keys(skills).map((key) => (
                            <SkillProgress key={key} skillId={key} userSkill={skills[key]} />
                        ))}
                    </div>

                    {/* Special Achievements Section */}
                    <div className="mt-8">
                        <h3 className="text-3xl text-yellow-400 font-bold uppercase tracking-widest mb-4 border-b-2 border-stone-600 pb-2">
                            {t('menu.special')}
                        </h3>
                        <div className="grid grid-cols-6 gap-3">
                            {Object.values(ACHIEVEMENTS).map((achievement, index) => (
                                <AchievementTile
                                    key={achievement.id}
                                    achievement={achievement}
                                    index={index}
                                    stats={stats}
                                    skills={skills}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MenuDrawer;
