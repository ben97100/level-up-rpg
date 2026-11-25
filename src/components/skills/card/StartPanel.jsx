/**
 * Bas de la carte hors combat (D-06 étape 5), extrait de SkillCard.jsx : description de la tâche
 * et bouton de combat, aux couleurs du fond de la carte.
 */
import { buttonStyleFrom } from '../../../domain/cardAppearance';

const StartPanel = ({ config, onStartBattle }) => (
    <div className="flex-1 flex flex-col items-center justify-center">
        <p className="text-gray-400 text-center mb-4 px-2">{config.taskDescription}</p>
        <button
            onClick={onStartBattle}
            style={buttonStyleFrom(config.colorStyle)}
            className={`w-full text-white text-3xl font-bold py-6 rounded-lg active:shadow-none active:translate-y-[6px] transition-all border-2 uppercase tracking-wider`}
        >
            {config.actionName}
        </button>
    </div>
);

export default StartPanel;
