/**
 * Banque de secours du jeu de trivia (D-43) : questions écrites par l'équipe (aucune copie de l'API Open Trivia DB,
 * dont les questions sont sous licence CC BY-SA). Servie quand l'API est indisponible, en retard ou limitée (1 appel / 5 s).
 * 12 questions par difficulté (easy, medium, hard), chacune en anglais et en français, avec 3 mauvaises réponses.
 * Ajouter une langue : ajouter sa clé (`es: {…}`) à chaque question ; une langue absente retombe sur l'anglais.
 */
export const FALLBACK_QUESTIONS = [
    {
        difficulty: 'easy',
        en: {
            question: 'What color do you get by mixing blue and yellow?',
            correct: 'Green',
            wrong: ['Red', 'Purple', 'Orange'],
        },
        fr: {
            question: 'Quelle couleur obtient-on en mélangeant du bleu et du jaune ?',
            correct: 'Vert',
            wrong: ['Rouge', 'Violet', 'Orange'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'How many legs does a spider have?', correct: '8', wrong: ['6', '4', '10'] },
        fr: { question: 'Combien de pattes a une araignée ?', correct: '8', wrong: ['6', '4', '10'] },
    },
    {
        difficulty: 'easy',
        en: { question: 'Which animal says “moo”?', correct: 'The cow', wrong: ['The dog', 'The cat', 'The horse'] },
        fr: {
            question: 'Quel animal fait « meuh » ?',
            correct: 'La vache',
            wrong: ['Le chien', 'Le chat', 'Le cheval'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'How many days are there in a week?', correct: '7', wrong: ['5', '6', '8'] },
        fr: { question: 'Combien y a-t-il de jours dans une semaine ?', correct: '7', wrong: ['5', '6', '8'] },
    },
    {
        difficulty: 'easy',
        en: { question: 'What is the capital of France?', correct: 'Paris', wrong: ['Rome', 'Madrid', 'Berlin'] },
        fr: {
            question: 'Quelle est la capitale de la France ?',
            correct: 'Paris',
            wrong: ['Rome', 'Madrid', 'Berlin'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'Which planet do we live on?', correct: 'Earth', wrong: ['Mars', 'Venus', 'Jupiter'] },
        fr: { question: 'Sur quelle planète vivons-nous ?', correct: 'La Terre', wrong: ['Mars', 'Vénus', 'Jupiter'] },
    },
    {
        difficulty: 'easy',
        en: { question: 'What do bees make?', correct: 'Honey', wrong: ['Milk', 'Bread', 'Silk'] },
        fr: {
            question: 'Que fabriquent les abeilles ?',
            correct: 'Du miel',
            wrong: ['Du lait', 'Du pain', 'De la soie'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'How many months are there in a year?', correct: '12', wrong: ['10', '11', '13'] },
        fr: { question: 'Combien y a-t-il de mois dans une année ?', correct: '12', wrong: ['10', '11', '13'] },
    },
    {
        difficulty: 'easy',
        en: {
            question: 'Which shape has three sides?',
            correct: 'A triangle',
            wrong: ['A square', 'A circle', 'A rectangle'],
        },
        fr: {
            question: 'Quelle forme a trois côtés ?',
            correct: 'Un triangle',
            wrong: ['Un carré', 'Un cercle', 'Un rectangle'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'What is frozen water called?', correct: 'Ice', wrong: ['Steam', 'A cloud', 'Rain'] },
        fr: {
            question: 'Comment appelle-t-on l’eau gelée ?',
            correct: 'La glace',
            wrong: ['La vapeur', 'Un nuage', 'La pluie'],
        },
    },
    {
        difficulty: 'easy',
        en: {
            question: 'Which fruit is yellow and curved?',
            correct: 'A banana',
            wrong: ['An apple', 'A cherry', 'A grape'],
        },
        fr: {
            question: 'Quel fruit est jaune et courbé ?',
            correct: 'La banane',
            wrong: ['La pomme', 'La cerise', 'Le raisin'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'Which season comes after winter?', correct: 'Spring', wrong: ['Summer', 'Autumn', 'Winter'] },
        fr: {
            question: 'Quelle saison vient après l’hiver ?',
            correct: 'Le printemps',
            wrong: ['L’été', 'L’automne', 'L’hiver'],
        },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'What is the largest ocean on Earth?',
            correct: 'The Pacific Ocean',
            wrong: ['The Atlantic Ocean', 'The Indian Ocean', 'The Arctic Ocean'],
        },
        fr: {
            question: 'Quel est le plus grand océan de la Terre ?',
            correct: 'L’océan Pacifique',
            wrong: ['L’océan Atlantique', 'L’océan Indien', 'L’océan Arctique'],
        },
    },
    {
        difficulty: 'medium',
        en: { question: 'How many continents are there?', correct: '7', wrong: ['5', '6', '8'] },
        fr: { question: 'Combien y a-t-il de continents ?', correct: '7', wrong: ['5', '6', '8'] },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'Which gas do plants take in from the air?',
            correct: 'Carbon dioxide',
            wrong: ['Oxygen', 'Helium', 'Nitrogen'],
        },
        fr: {
            question: 'Quel gaz les plantes absorbent-elles dans l’air ?',
            correct: 'Le dioxyde de carbone',
            wrong: ['L’oxygène', 'L’hélium', 'L’azote'],
        },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'Who painted the Mona Lisa?',
            correct: 'Leonardo da Vinci',
            wrong: ['Pablo Picasso', 'Vincent van Gogh', 'Claude Monet'],
        },
        fr: {
            question: 'Qui a peint la Joconde ?',
            correct: 'Léonard de Vinci',
            wrong: ['Pablo Picasso', 'Vincent van Gogh', 'Claude Monet'],
        },
    },
    {
        difficulty: 'medium',
        en: { question: 'What is the capital of Italy?', correct: 'Rome', wrong: ['Milan', 'Venice', 'Naples'] },
        fr: { question: 'Quelle est la capitale de l’Italie ?', correct: 'Rome', wrong: ['Milan', 'Venise', 'Naples'] },
    },
    {
        difficulty: 'medium',
        en: { question: 'How many sides does a hexagon have?', correct: '6', wrong: ['5', '7', '8'] },
        fr: { question: 'Combien de côtés a un hexagone ?', correct: '6', wrong: ['5', '7', '8'] },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'Which is the fastest land animal?',
            correct: 'The cheetah',
            wrong: ['The lion', 'The horse', 'The elephant'],
        },
        fr: {
            question: 'Quel est l’animal terrestre le plus rapide ?',
            correct: 'Le guépard',
            wrong: ['Le lion', 'Le cheval', 'L’éléphant'],
        },
    },
    {
        difficulty: 'medium',
        en: { question: 'What is H2O more commonly called?', correct: 'Water', wrong: ['Salt', 'Oxygen', 'Sugar'] },
        fr: {
            question: 'Comment appelle-t-on plus souvent le H2O ?',
            correct: 'L’eau',
            wrong: ['Le sel', 'L’oxygène', 'Le sucre'],
        },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'Which planet is known as the Red Planet?',
            correct: 'Mars',
            wrong: ['Venus', 'Jupiter', 'Mercury'],
        },
        fr: {
            question: 'Quelle planète est surnommée la planète rouge ?',
            correct: 'Mars',
            wrong: ['Vénus', 'Jupiter', 'Mercure'],
        },
    },
    {
        difficulty: 'medium',
        en: { question: 'How many minutes are there in an hour?', correct: '60', wrong: ['30', '90', '100'] },
        fr: { question: 'Combien y a-t-il de minutes dans une heure ?', correct: '60', wrong: ['30', '90', '100'] },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'Which instrument has black and white keys?',
            correct: 'The piano',
            wrong: ['The guitar', 'The drum', 'The flute'],
        },
        fr: {
            question: 'Quel instrument a des touches noires et blanches ?',
            correct: 'Le piano',
            wrong: ['La guitare', 'Le tambour', 'La flûte'],
        },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'What is the largest mammal?',
            correct: 'The blue whale',
            wrong: ['The elephant', 'The giraffe', 'The hippopotamus'],
        },
        fr: {
            question: 'Quel est le plus grand mammifère ?',
            correct: 'La baleine bleue',
            wrong: ['L’éléphant', 'La girafe', 'L’hippopotame'],
        },
    },
    {
        difficulty: 'hard',
        en: { question: 'What is the chemical symbol for gold?', correct: 'Au', wrong: ['Ag', 'Gd', 'Go'] },
        fr: { question: 'Quel est le symbole chimique de l’or ?', correct: 'Au', wrong: ['Ag', 'Gd', 'Go'] },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'Of which country is Tokyo the capital?',
            correct: 'Japan',
            wrong: ['China', 'South Korea', 'Thailand'],
        },
        fr: {
            question: 'De quel pays Tokyo est-elle la capitale ?',
            correct: 'Le Japon',
            wrong: ['La Chine', 'La Corée du Sud', 'La Thaïlande'],
        },
    },
    {
        difficulty: 'hard',
        en: { question: 'How many bones does an adult human have?', correct: '206', wrong: ['106', '306', '412'] },
        fr: { question: 'Combien d’os a un adulte ?', correct: '206', wrong: ['106', '306', '412'] },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'What is the longest river in France?',
            correct: 'The Loire',
            wrong: ['The Seine', 'The Rhône', 'The Garonne'],
        },
        fr: {
            question: 'Quel est le plus long fleuve de France ?',
            correct: 'La Loire',
            wrong: ['La Seine', 'Le Rhône', 'La Garonne'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'Which planet has the most visible rings?',
            correct: 'Saturn',
            wrong: ['Jupiter', 'Uranus', 'Mars'],
        },
        fr: {
            question: 'Quelle planète a les anneaux les plus visibles ?',
            correct: 'Saturne',
            wrong: ['Jupiter', 'Uranus', 'Mars'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'In which year did humans first walk on the Moon?',
            correct: '1969',
            wrong: ['1959', '1972', '1981'],
        },
        fr: {
            question: 'En quelle année des humains ont-ils marché sur la Lune pour la première fois ?',
            correct: '1969',
            wrong: ['1959', '1972', '1981'],
        },
    },
    {
        difficulty: 'hard',
        en: { question: 'What is the smallest prime number?', correct: '2', wrong: ['0', '1', '3'] },
        fr: { question: 'Quel est le plus petit nombre premier ?', correct: '2', wrong: ['0', '1', '3'] },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'Who wrote “Romeo and Juliet”?',
            correct: 'William Shakespeare',
            wrong: ['Charles Dickens', 'Jane Austen', 'Mark Twain'],
        },
        fr: {
            question: 'Qui a écrit « Roméo et Juliette » ?',
            correct: 'William Shakespeare',
            wrong: ['Molière', 'Victor Hugo', 'Jules Verne'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'What is the capital of Australia?',
            correct: 'Canberra',
            wrong: ['Sydney', 'Melbourne', 'Perth'],
        },
        fr: {
            question: 'Quelle est la capitale de l’Australie ?',
            correct: 'Canberra',
            wrong: ['Sydney', 'Melbourne', 'Perth'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'What is the hardest natural material?',
            correct: 'Diamond',
            wrong: ['Gold', 'Iron', 'Quartz'],
        },
        fr: {
            question: 'Quel est le matériau naturel le plus dur ?',
            correct: 'Le diamant',
            wrong: ['L’or', 'Le fer', 'Le quartz'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'Which element has the atomic number 1?',
            correct: 'Hydrogen',
            wrong: ['Helium', 'Oxygen', 'Carbon'],
        },
        fr: {
            question: 'Quel élément a le numéro atomique 1 ?',
            correct: 'L’hydrogène',
            wrong: ['L’hélium', 'L’oxygène', 'Le carbone'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'What is the highest mountain above sea level?',
            correct: 'Mount Everest',
            wrong: ['K2', 'Mont Blanc', 'Kilimanjaro'],
        },
        fr: {
            question: 'Quelle est la plus haute montagne du monde ?',
            correct: 'L’Everest',
            wrong: ['K2', 'Le mont Blanc', 'Le Kilimandjaro'],
        },
    },
];
