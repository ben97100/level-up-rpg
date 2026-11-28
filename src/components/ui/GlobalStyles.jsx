/**
 * Styles globaux du jeu (D-11).
 * Le CSS, autrefois écrit dans une chaîne injectée au rendu, vit dans des fichiers `src/styles/*.css`,
 * importés ici et regroupés par Vite dans le bundle CSS. L'ordre des imports est l'ordre d'origine des règles :
 * ne pas le changer (la cascade en dépend). Ces fichiers ne sont pas dans une `@layer`, comme avant :
 * ils passent devant les utilitaires Tailwind. La police VT323 est chargée par `src/app/index.css`.
 * Le composant ne rend rien ; il est gardé pour que `App.jsx` reste inchangé.
 */
import '../../styles/base.css'; // body, barre cachée, animations générales, 3D, sliders
import '../../styles/card-borders.css'; // halo de la carte choisie, bordures par palier, effets de bordure
import '../../styles/carousel.css'; // chevrons du carrousel
import '../../styles/auras.css'; // auras des mobs en combat (MobWithAura, attribut data-aura)
import '../../styles/achievement-borders.css'; // effets de bordure débloqués par les succès

const GlobalStyles = () => null;

export default GlobalStyles;
