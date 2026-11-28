/**
 * Textes d'une carte de compétence dans la langue du joueur (D-23, PR 3) : nom de la compétence (selon le thème),
 * nom de la table, bouton d'action, quête, et nom du mob avec son aura (gabarit par langue : « {mob} gelé »).
 * Les données restent en anglais (src/constants/) ; une clé absente (jeu ajouté, thème de test) garde le texte d'origine.
 */
import { useT } from '../../i18n/useT';
import { THEME_CONFIG } from '../../constants/themes';
import { AURA_ADJECTIVES } from '../../domain/mobDisplayUtils';
import { mobNameForTheme } from '../../themes/themeFiles';
import { useLanguage } from '../../i18n/useT';

/** Identifiant d'un thème à partir de sa configuration (`THEME_CONFIG.kpop` → `'kpop'`) ; inconnu : undefined. */
export const themeIdOf = (themeData) => Object.keys(THEME_CONFIG).find((id) => THEME_CONFIG[id] === themeData);

/**
 * Nom du mob (D-39 : celui du thème, noms.json, sinon l'origine) et nom avec son aura en combat
 * (gabarit par langue : « {mob} gelé »).
 */
const mobTexts = ({ themeId, look, mobAura, isBattling, language, translated }) => {
    const themedMobName = themeId ? mobNameForTheme(themeId, look.mobName, language) : null;
    const mobName = themedMobName ?? look.mobName;
    if (isBattling && mobAura && AURA_ADJECTIVES[mobAura]) {
        return { mobName, mobNameWithAura: translated(`aura.${mobAura}`, look.mobNameWithAura, { mob: mobName }) };
    }
    return { mobName, mobNameWithAura: themedMobName ?? look.mobNameWithAura };
};

/**
 * @param {{ config, themeData, look: { skillName, mobName, mobNameWithAura }, mobAura, isBattling }} card
 * @returns {{ skillName, fantasyName, actionName, taskDescription, mobName, mobNameWithAura }}
 */
export const useCardTexts = ({ config, themeData, look, mobAura, isBattling }) => {
    const t = useT();
    const { language } = useLanguage();
    const translated = (key, original, values) => {
        const text = t(key, values);
        return text === key ? original : text;
    };
    const themeId = themeIdOf(themeData);
    const themedName = themeId && themeData.skills[config.id]?.name;
    const skillKey = themedName ? `themes.${themeId}.skills.${config.id}` : `skills.${config.id}.name`;
    const { mobName, mobNameWithAura } = mobTexts({ themeId, look, mobAura, isBattling, language, translated });
    return {
        skillName: themeId ? translated(skillKey, look.skillName) : look.skillName,
        fantasyName: translated(`skills.${config.id}.fantasyName`, config.fantasyName),
        actionName: translated(`skills.${config.id}.actionName`, config.actionName),
        taskDescription: translated(`skills.${config.id}.taskDescription`, config.taskDescription),
        mobName,
        mobNameWithAura,
    };
};
