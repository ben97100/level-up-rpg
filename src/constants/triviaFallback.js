/**
 * Banque de secours du jeu de trivia (D-43) : questions écrites par l'équipe (aucune copie de l'API Open Trivia DB,
 * dont les questions sont sous licence CC BY-SA). Servie quand l'API est indisponible, en retard ou limitée (1 appel / 5 s).
 * 32 questions par difficulté (easy, medium, hard), chacune en anglais et en français, avec 3 mauvaises réponses.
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
        en: {
            question: 'Which season comes after winter?',
            correct: 'Spring',
            wrong: ['Summer', 'Autumn', 'The rainy season'],
        },
        fr: {
            question: 'Quelle saison vient après l’hiver ?',
            correct: 'Le printemps',
            wrong: ['L’été', 'L’automne', 'La saison des pluies'],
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
        // D-56 : l'école française enseigne souvent 5 ou 6 continents ; la question précise le modèle visé (7).
        en: {
            question: 'In the most widely used model in the world, how many continents are there?',
            correct: '7',
            wrong: ['5', '6', '8'],
        },
        fr: {
            question: 'Dans le modèle le plus utilisé dans le monde, combien y a-t-il de continents ?',
            correct: '7',
            wrong: ['5', '6', '8'],
        },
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
            question: 'Tokyo is the capital of which country?',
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
            question: 'Quelle est la plus haute montagne du monde au-dessus du niveau de la mer ?',
            correct: 'L’Everest',
            wrong: ['K2', 'Le mont Blanc', 'Le Kilimandjaro'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'What color is a ripe tomato?', correct: 'Red', wrong: ['Blue', 'Purple', 'White'] },
        fr: {
            question: 'De quelle couleur est une tomate mûre ?',
            correct: 'Rouge',
            wrong: ['Bleu', 'Violet', 'Blanc'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'How many wheels does a bicycle have?', correct: '2', wrong: ['1', '3', '4'] },
        fr: { question: 'Combien de roues a un vélo ?', correct: '2', wrong: ['1', '3', '4'] },
    },
    {
        difficulty: 'easy',
        en: {
            question: 'Which animal is known as man’s best friend?',
            correct: 'The dog',
            wrong: ['The cat', 'The fish', 'The bird'],
        },
        fr: {
            question: 'Quel animal est surnommé le meilleur ami de l’homme ?',
            correct: 'Le chien',
            wrong: ['Le chat', 'Le poisson', 'L’oiseau'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'What do we use to see?', correct: 'Our eyes', wrong: ['Our ears', 'Our nose', 'Our hands'] },
        fr: { question: 'Avec quoi voit-on ?', correct: 'Les yeux', wrong: ['Les oreilles', 'Le nez', 'Les mains'] },
    },
    {
        difficulty: 'easy',
        en: {
            question: 'Which animal has a long trunk?',
            correct: 'The elephant',
            wrong: ['The giraffe', 'The lion', 'The monkey'],
        },
        fr: {
            question: 'Quel animal a une longue trompe ?',
            correct: 'L’éléphant',
            wrong: ['La girafe', 'Le lion', 'Le singe'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'How many fingers are on one hand?', correct: '5', wrong: ['4', '6', '10'] },
        fr: { question: 'Combien de doigts a une main ?', correct: '5', wrong: ['4', '6', '10'] },
    },
    {
        difficulty: 'easy',
        en: {
            question: 'What color is the sun in children’s drawings?',
            correct: 'Yellow',
            wrong: ['Blue', 'Green', 'Black'],
        },
        fr: {
            question: 'De quelle couleur dessine-t-on le soleil ?',
            correct: 'Jaune',
            wrong: ['Bleu', 'Vert', 'Noir'],
        },
    },
    {
        difficulty: 'easy',
        en: {
            question: 'Which of these is a fruit?',
            correct: 'A strawberry',
            wrong: ['A carrot', 'A potato', 'A lettuce'],
        },
        fr: {
            question: 'Lequel de ces aliments est un fruit ?',
            correct: 'La fraise',
            wrong: ['La carotte', 'La pomme de terre', 'La salade'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'What is the opposite of “hot”?', correct: 'Cold', wrong: ['Tall', 'Fast', 'Loud'] },
        fr: { question: 'Quel est le contraire de « chaud » ?', correct: 'Froid', wrong: ['Grand', 'Rapide', 'Fort'] },
    },
    {
        difficulty: 'easy',
        en: {
            question: 'Which sea animal has eight arms?',
            correct: 'The octopus',
            wrong: ['The dolphin', 'The shark', 'The crab'],
        },
        fr: {
            question: 'Quel animal marin a huit bras ?',
            correct: 'La pieuvre',
            wrong: ['Le dauphin', 'Le requin', 'Le crabe'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'What do cows give us to drink?', correct: 'Milk', wrong: ['Juice', 'Soda', 'Tea'] },
        fr: {
            question: 'Que nous donnent les vaches à boire ?',
            correct: 'Du lait',
            wrong: ['Du jus', 'Du soda', 'Du thé'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'How many wheels does a car usually have?', correct: '4', wrong: ['2', '3', '6'] },
        fr: { question: 'Combien de roues a une voiture ?', correct: '4', wrong: ['2', '3', '6'] },
    },
    {
        difficulty: 'easy',
        en: { question: 'Which season is the hottest?', correct: 'Summer', wrong: ['Winter', 'Spring', 'Autumn'] },
        fr: {
            question: 'Quelle est la saison la plus chaude ?',
            correct: 'L’été',
            wrong: ['L’hiver', 'Le printemps', 'L’automne'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'What color is grass?', correct: 'Green', wrong: ['Pink', 'Orange', 'Grey'] },
        fr: { question: 'De quelle couleur est l’herbe ?', correct: 'Verte', wrong: ['Rose', 'Orange', 'Grise'] },
    },
    {
        difficulty: 'easy',
        en: { question: 'Which animal can fly?', correct: 'A bird', wrong: ['A fish', 'A horse', 'A turtle'] },
        fr: {
            question: 'Quel animal peut voler ?',
            correct: 'L’oiseau',
            wrong: ['Le poisson', 'Le cheval', 'La tortue'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'What is the first letter of the alphabet?', correct: 'A', wrong: ['B', 'Z', 'M'] },
        fr: { question: 'Quelle est la première lettre de l’alphabet ?', correct: 'A', wrong: ['B', 'Z', 'M'] },
    },
    {
        difficulty: 'easy',
        en: { question: 'How many eyes do we have?', correct: '2', wrong: ['1', '3', '4'] },
        fr: { question: 'Combien d’yeux avons-nous ?', correct: '2', wrong: ['1', '3', '4'] },
    },
    {
        difficulty: 'easy',
        en: { question: 'Which one is a vehicle?', correct: 'A bus', wrong: ['A tree', 'A chair', 'A cloud'] },
        fr: {
            question: 'Lequel est un véhicule ?',
            correct: 'Un autobus',
            wrong: ['Un arbre', 'Une chaise', 'Un nuage'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'What do we call a baby cat?', correct: 'A kitten', wrong: ['A puppy', 'A chick', 'A calf'] },
        fr: {
            question: 'Comment appelle-t-on le petit du chat ?',
            correct: 'Un chaton',
            wrong: ['Un chiot', 'Un poussin', 'Un veau'],
        },
    },
    {
        difficulty: 'easy',
        en: { question: 'What do you wear on your feet?', correct: 'Shoes', wrong: ['Gloves', 'A hat', 'A scarf'] },
        fr: {
            question: 'Que met-on aux pieds ?',
            correct: 'Des chaussures',
            wrong: ['Des gants', 'Un chapeau', 'Une écharpe'],
        },
    },
    {
        difficulty: 'medium',
        en: { question: 'What is the capital of Spain?', correct: 'Madrid', wrong: ['Barcelona', 'Seville', 'Lisbon'] },
        fr: {
            question: 'Quelle est la capitale de l’Espagne ?',
            correct: 'Madrid',
            wrong: ['Barcelone', 'Séville', 'Lisbonne'],
        },
    },
    {
        difficulty: 'medium',
        en: { question: 'Which planet is closest to the Sun?', correct: 'Mercury', wrong: ['Venus', 'Earth', 'Mars'] },
        fr: {
            question: 'Quelle planète est la plus proche du Soleil ?',
            correct: 'Mercure',
            wrong: ['Vénus', 'La Terre', 'Mars'],
        },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'How many players does a football (soccer) team have on the field?',
            correct: '11',
            wrong: ['9', '10', '12'],
        },
        fr: {
            question: 'Combien de joueurs une équipe de football a-t-elle sur le terrain ?',
            correct: '11',
            wrong: ['9', '10', '12'],
        },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'What is the largest planet in our solar system?',
            correct: 'Jupiter',
            wrong: ['Saturn', 'Earth', 'Neptune'],
        },
        fr: {
            question: 'Quelle est la plus grande planète du système solaire ?',
            correct: 'Jupiter',
            wrong: ['Saturne', 'La Terre', 'Neptune'],
        },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'Which language is spoken in Brazil?',
            correct: 'Portuguese',
            wrong: ['Spanish', 'English', 'French'],
        },
        fr: {
            question: 'Quelle langue parle-t-on au Brésil ?',
            correct: 'Le portugais',
            wrong: ['L’espagnol', 'L’anglais', 'Le français'],
        },
    },
    {
        difficulty: 'medium',
        en: { question: 'How many strings does a standard guitar have?', correct: '6', wrong: ['4', '5', '8'] },
        fr: { question: 'Combien de cordes a une guitare classique ?', correct: '6', wrong: ['4', '5', '8'] },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'What is the force that pulls objects toward the Earth called?',
            correct: 'Gravity',
            wrong: ['Magnetism', 'Friction', 'Wind'],
        },
        fr: {
            question: 'Comment s’appelle la force qui attire les objets vers la Terre ?',
            correct: 'La gravité',
            wrong: ['Le magnétisme', 'Le frottement', 'Le vent'],
        },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'Which of these animals is a reptile?',
            correct: 'The crocodile',
            wrong: ['The frog', 'The dolphin', 'The bat'],
        },
        fr: {
            question: 'Lequel de ces animaux est un reptile ?',
            correct: 'Le crocodile',
            wrong: ['La grenouille', 'Le dauphin', 'La chauve-souris'],
        },
    },
    {
        difficulty: 'medium',
        en: { question: 'What is the capital of Germany?', correct: 'Berlin', wrong: ['Munich', 'Hamburg', 'Vienna'] },
        fr: {
            question: 'Quelle est la capitale de l’Allemagne ?',
            correct: 'Berlin',
            wrong: ['Munich', 'Hambourg', 'Vienne'],
        },
    },
    {
        difficulty: 'medium',
        en: { question: 'How many legs does an insect have?', correct: '6', wrong: ['4', '8', '10'] },
        fr: { question: 'Combien de pattes a un insecte ?', correct: '6', wrong: ['4', '8', '10'] },
    },
    {
        difficulty: 'medium',
        en: { question: 'What do bees collect from flowers?', correct: 'Nectar', wrong: ['Sand', 'Water', 'Wood'] },
        fr: {
            question: 'Que récoltent les abeilles sur les fleurs ?',
            correct: 'Du nectar',
            wrong: ['Du sable', 'De l’eau', 'Du bois'],
        },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'At what temperature does water freeze, in degrees Celsius?',
            correct: '0',
            wrong: ['10', '32', '100'],
        },
        fr: {
            question: 'À quelle température l’eau gèle-t-elle, en degrés Celsius ?',
            correct: '0',
            wrong: ['10', '32', '100'],
        },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'Who wrote “The Little Prince”?',
            correct: 'Antoine de Saint-Exupéry',
            wrong: ['Victor Hugo', 'Jules Verne', 'Molière'],
        },
        fr: {
            question: 'Qui a écrit « Le Petit Prince » ?',
            correct: 'Antoine de Saint-Exupéry',
            wrong: ['Victor Hugo', 'Jules Verne', 'Molière'],
        },
    },
    {
        difficulty: 'medium',
        en: { question: 'Which continent is Egypt in?', correct: 'Africa', wrong: ['Asia', 'Europe', 'South America'] },
        fr: {
            question: 'Sur quel continent se trouve l’Égypte ?',
            correct: 'L’Afrique',
            wrong: ['L’Asie', 'L’Europe', 'L’Amérique du Sud'],
        },
    },
    {
        difficulty: 'medium',
        en: { question: 'How many sides does an octagon have?', correct: '8', wrong: ['6', '7', '10'] },
        fr: { question: 'Combien de côtés a un octogone ?', correct: '8', wrong: ['6', '7', '10'] },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'Which organ pumps blood around the body?',
            correct: 'The heart',
            wrong: ['The liver', 'The lungs', 'The stomach'],
        },
        fr: {
            question: 'Quel organe fait circuler le sang dans le corps ?',
            correct: 'Le cœur',
            wrong: ['Le foie', 'Les poumons', 'L’estomac'],
        },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'Which is the largest country in the world by area?',
            correct: 'Russia',
            wrong: ['Canada', 'China', 'Brazil'],
        },
        fr: {
            question: 'Quel est le plus grand pays du monde par sa superficie ?',
            correct: 'La Russie',
            wrong: ['Le Canada', 'La Chine', 'Le Brésil'],
        },
    },
    {
        difficulty: 'medium',
        en: { question: 'What is the main ingredient of bread?', correct: 'Flour', wrong: ['Sugar', 'Salt', 'Butter'] },
        fr: {
            question: 'Quel est l’ingrédient principal du pain ?',
            correct: 'La farine',
            wrong: ['Le sucre', 'Le sel', 'Le beurre'],
        },
    },
    {
        difficulty: 'medium',
        en: { question: 'How many hours are there in a day?', correct: '24', wrong: ['12', '20', '60'] },
        fr: { question: 'Combien y a-t-il d’heures dans une journée ?', correct: '24', wrong: ['12', '20', '60'] },
    },
    {
        difficulty: 'medium',
        en: {
            question: 'What is the currency of Japan?',
            correct: 'The yen',
            wrong: ['The dollar', 'The euro', 'The pound'],
        },
        fr: {
            question: 'Quelle est la monnaie du Japon ?',
            correct: 'Le yen',
            wrong: ['Le dollar', 'L’euro', 'La livre'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'What is the capital of Canada?',
            correct: 'Ottawa',
            wrong: ['Toronto', 'Montreal', 'Vancouver'],
        },
        fr: {
            question: 'Quelle est la capitale du Canada ?',
            correct: 'Ottawa',
            wrong: ['Toronto', 'Montréal', 'Vancouver'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'Who was the first President of the United States?',
            correct: 'George Washington',
            wrong: ['Abraham Lincoln', 'Thomas Jefferson', 'John Adams'],
        },
        fr: {
            question: 'Qui fut le premier président des États-Unis ?',
            correct: 'George Washington',
            wrong: ['Abraham Lincoln', 'Thomas Jefferson', 'John Adams'],
        },
    },
    {
        difficulty: 'hard',
        en: { question: 'What is the chemical symbol for sodium?', correct: 'Na', wrong: ['So', 'S', 'Sd'] },
        fr: { question: 'Quel est le symbole chimique du sodium ?', correct: 'Na', wrong: ['So', 'S', 'Sd'] },
    },
    {
        difficulty: 'hard',
        en: { question: 'How many strings does a violin have?', correct: '4', wrong: ['3', '5', '6'] },
        fr: { question: 'Combien de cordes a un violon ?', correct: '4', wrong: ['3', '5', '6'] },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'Which is the smallest ocean?',
            correct: 'The Arctic Ocean',
            wrong: ['The Indian Ocean', 'The Atlantic Ocean', 'The Pacific Ocean'],
        },
        fr: {
            question: 'Quel est le plus petit océan ?',
            correct: 'L’océan Arctique',
            wrong: ['L’océan Indien', 'L’océan Atlantique', 'L’océan Pacifique'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'What is the capital of Brazil?',
            correct: 'Brasília',
            wrong: ['Rio de Janeiro', 'São Paulo', 'Salvador'],
        },
        fr: {
            question: 'Quelle est la capitale du Brésil ?',
            correct: 'Brasilia',
            wrong: ['Rio de Janeiro', 'São Paulo', 'Salvador'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'According to legend, who discovered gravity after seeing an apple fall?',
            correct: 'Isaac Newton',
            wrong: ['Albert Einstein', 'Galileo Galilei', 'Nikola Tesla'],
        },
        fr: {
            question: 'Selon la légende, qui a découvert la gravité en voyant tomber une pomme ?',
            correct: 'Isaac Newton',
            wrong: ['Albert Einstein', 'Galilée', 'Nikola Tesla'],
        },
    },
    {
        difficulty: 'hard',
        en: { question: 'What is the square root of 144?', correct: '12', wrong: ['14', '11', '72'] },
        fr: { question: 'Quelle est la racine carrée de 144 ?', correct: '12', wrong: ['14', '11', '72'] },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'Which gas makes up most of Earth’s atmosphere?',
            correct: 'Nitrogen',
            wrong: ['Oxygen', 'Carbon dioxide', 'Hydrogen'],
        },
        fr: {
            question: 'Quel gaz compose l’essentiel de l’atmosphère terrestre ?',
            correct: 'L’azote',
            wrong: ['L’oxygène', 'Le dioxyde de carbone', 'L’hydrogène'],
        },
    },
    {
        difficulty: 'hard',
        en: { question: 'In which city is the Colosseum?', correct: 'Rome', wrong: ['Athens', 'Paris', 'Madrid'] },
        fr: {
            question: 'Dans quelle ville se trouve le Colisée ?',
            correct: 'Rome',
            wrong: ['Athènes', 'Paris', 'Madrid'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'Which metal is liquid at room temperature?',
            correct: 'Mercury',
            wrong: ['Iron', 'Gold', 'Copper'],
        },
        fr: {
            question: 'Quel métal est liquide à température ambiante ?',
            correct: 'Le mercure',
            wrong: ['Le fer', 'L’or', 'Le cuivre'],
        },
    },
    {
        difficulty: 'hard',
        en: { question: 'How many hearts does an octopus have?', correct: '3', wrong: ['1', '2', '8'] },
        fr: { question: 'Combien de cœurs a une pieuvre ?', correct: '3', wrong: ['1', '2', '8'] },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'Who painted “The Starry Night”?',
            correct: 'Vincent van Gogh',
            wrong: ['Claude Monet', 'Pablo Picasso', 'Salvador Dalí'],
        },
        fr: {
            question: 'Qui a peint « La Nuit étoilée » ?',
            correct: 'Vincent van Gogh',
            wrong: ['Claude Monet', 'Pablo Picasso', 'Salvador Dalí'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'Which planet is the farthest from the Sun?',
            correct: 'Neptune',
            wrong: ['Uranus', 'Saturn', 'Pluto'],
        },
        fr: {
            question: 'Quelle planète est la plus éloignée du Soleil ?',
            correct: 'Neptune',
            wrong: ['Uranus', 'Saturne', 'Pluton'],
        },
    },
    {
        difficulty: 'hard',
        en: { question: 'How many keys does a standard piano have?', correct: '88', wrong: ['76', '92', '100'] },
        fr: { question: 'Combien de touches a un piano standard ?', correct: '88', wrong: ['76', '92', '100'] },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'In which country are the Pyramids of Giza?',
            correct: 'Egypt',
            wrong: ['Mexico', 'Peru', 'Greece'],
        },
        fr: {
            question: 'Dans quel pays se trouvent les pyramides de Gizeh ?',
            correct: 'L’Égypte',
            wrong: ['Le Mexique', 'Le Pérou', 'La Grèce'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'What is the name of the galaxy that contains our solar system?',
            correct: 'The Milky Way',
            wrong: ['Andromeda', 'The Whirlpool', 'Triangulum'],
        },
        fr: {
            question: 'Comment s’appelle la galaxie qui contient notre système solaire ?',
            correct: 'La Voie lactée',
            wrong: ['Andromède', 'Le Tourbillon', 'Le Triangle'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'Which vitamin does our body make with the help of sunlight?',
            correct: 'Vitamin D',
            wrong: ['Vitamin A', 'Vitamin C', 'Vitamin K'],
        },
        fr: {
            question: 'Quelle vitamine fabrique-t-on grâce au soleil ?',
            correct: 'La vitamine D',
            wrong: ['La vitamine A', 'La vitamine C', 'La vitamine K'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'Which is the smallest continent?',
            correct: 'Oceania',
            wrong: ['Europe', 'Antarctica', 'South America'],
        },
        fr: {
            question: 'Quel est le plus petit continent ?',
            correct: 'L’Océanie',
            wrong: ['L’Europe', 'L’Antarctique', 'L’Amérique du Sud'],
        },
    },
    {
        difficulty: 'hard',
        en: {
            question: 'Who is traditionally credited with inventing the telephone?',
            correct: 'Alexander Graham Bell',
            wrong: ['Thomas Edison', 'Nikola Tesla', 'Samuel Morse'],
        },
        fr: {
            question: 'À qui attribue-t-on traditionnellement l’invention du téléphone ?',
            correct: 'Alexander Graham Bell',
            wrong: ['Thomas Edison', 'Nikola Tesla', 'Samuel Morse'],
        },
    },
];
