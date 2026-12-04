/* =====================================================================
   HAUTE-TENSION — Données du jeu
   ---------------------------------------------------------------------
   Ce fichier est le SEUL endroit à modifier pour changer l'équilibrage :
   paramètres de règles, valeurs des cartes, composition des paquets.
   Les valeurs des cartes projet reprennent celles des cartes dessinées.
   ===================================================================== */
(function (root) {
  'use strict';

  /* ---------- Paramètres de règles (livret) ---------- */
  const CONFIG = {
    YEARS: 10,                 // 10 tours = 10 années
    STARTING_COINS: 20,        // pièces de départ par joueur
    STARTING_JOBS: 3,          // cartes métier en main au départ
    STARTING_PROJECTS: 5,      // cartes projet en main
    STARTING_GES: 40,          // départ si pas de table par nombre de joueurs (6 joueurs)
    STARTING_GES_BY_PLAYERS: { 4: 30, 5: 35, 6: 40 }, // départ du jeton GES selon le nombre de joueurs
    TARGET_GES: 10,            // victoire si GES <= 10 à la fin
    GES_LOSS: 50,              // si le CO₂-mètre atteint cette valeur, tout le monde perd
    GES_MIN: 0,                // le jeton ne descend pas sous 0
    GES_MAX: 60,               // limite d'affichage de la jauge
    TAX_AMOUNT: 2,             // coût du département à la fin de chaque année
    JOB_DRAW_COST: 1,          // recruter depuis la pioche
    JOB_TRADE_COST: 2,         // acheter à un autre joueur (payé au joueur)
    JOB_SELL_GAIN: 1,          // vendre (défausser) une carte métier
    PROJECT_CHANGE_GAIN: 0,    // changer de projet (0 dans le livret)
    JOB_ACTIONS: 2,            // actions métier par tour
    REFILL_PROJECT_HAND: true, // après une réalisation, on repioche un projet
    ALEAS_ENABLED: true,
  };

  /* ---------- Variantes proposées au lancement d'une partie ----------
     Résultats des simulations (bots « normal », 4 / 5 / 6 joueurs) :
       livret     : ~30 / 47 / 60 % de victoires, 85-90 % de joueurs éliminés
       equilibree : ~95 / 91 / 89 % de victoires, 27-37 % de joueurs éliminés */
  const PRESETS = {
    livret: { label: 'Règles du livret', desc: '20 pièces, taxe de 2, changer de projet ne rapporte rien.', config: {} },
    equilibree: { label: 'Variante équilibrée', desc: 'Taxe de 1 pièce, changer de projet rapporte 1 pièce.', config: { TAX_AMOUNT: 1, PROJECT_CHANGE_GAIN: 1 } },
  };

  /* ---------- Les 4 familles de métiers (couleurs des cartes) ---------- */
  const COLORS = {
    RED:   { label: 'Production & maintenance des infrastructures', short: 'Production', hex: '#c8402a' },
    BLUE:  { label: 'Efficacité & réduction du gaspillage',         short: 'Efficacité', hex: '#3556b8' },
    BROWN: { label: 'Environnement & concertation',                  short: 'Environnement', hex: '#7a4a2c' },
    GREEN: { label: 'Le réseau (anticiper la demande, transporter l’énergie)', short: 'Réseau', hex: '#2f7d3a' },
  };
  const COLOR_ORDER = ['RED', 'BLUE', 'GREEN', 'BROWN'];

  /* ---------- Cartes métier ----------
     copies = nombre d'exemplaires dans la pioche commune.
     Choix : 48 cartes, proportionnelles à la demande des projets
     (rouge demandé par 6 projets, bleu et vert par 4, marron par 2). */
  const JOBS = {
    soudeur: {
      name: 'Soudeur·euse / Chaudronnier·ère', color: 'RED', copies: 8,
      img: 'assets/cartes/metier-soudeur.webp',
      fact: "En nucléaire, les soudeurs·euses passent des certifications ultra-exigeantes, équivalentes à celles de l'aéronautique : ils doivent parfois souder au millimètre près !",
      desc: "L'artisan du métal indispensable à la transition. Il façonne, assemble et répare les pièces métalliques complexes nécessaires à la construction des infrastructures énergétiques (mâts d'éoliennes, tuyauteries de réseaux de chaleur, méthaniseurs). Un métier manuel d'une précision absolue.",
    },
    chef_projet: {
      name: 'Chef·fe de projet renouvelable', color: 'RED', copies: 8,
      img: 'assets/cartes/metier-chef_projet_renouvelable.webp',
      fact: "Ils coordonnent les projets pour réduire les émissions. Plus de 345 000 postes sont attendus d'ici 2035 !",
      desc: "Le véritable chef d'orchestre. Il pilote le développement des nouvelles centrales (parcs éoliens, fermes solaires, etc.) de A à Z. De l'étude de faisabilité à la mise en service, il coordonne les équipes techniques, gère les budgets et veille au respect des délais.",
    },
    inge_efficacite: {
      name: 'Ingénieur·e efficacité énergétique', color: 'BLUE', copies: 6,
      img: 'assets/cartes/metier-inge_eff_ene.webp',
      fact: "Ce sont des alchimistes modernes. Ils transforment les bâtiments énergivores en pros de l'économie d'énergie… C'est pourquoi ce métier est en pleine expansion !",
      desc: "Le traqueur de gaspillage. Il réalise des audits thermiques complexes, analyse les bâtiments ou les industries, et conçoit des plans d'action sur-mesure pour réduire drastiquement leur facture énergétique et leur empreinte carbone.",
    },
    tech_renovation: {
      name: 'Technicien·ne rénovation énergétique', color: 'BLUE', copies: 6,
      img: 'assets/cartes/metier-technicien_renovation.webp',
      fact: "En aidant à passer de l'idée au projet concret, ils sont indispensables pour refaire nos maisons. C'est aussi le métier de la transition qui emploie le plus !",
      desc: "La personne d'action sur le terrain. Il réalise les travaux d'isolation (toitures, murs) et installe des systèmes de chauffage ultra-performants (pompes à chaleur). Il est l'acteur direct de la baisse de la consommation d'énergie dans nos logements.",
    },
    data_analyst: {
      name: 'Data analyst / Dispatcher', color: 'GREEN', copies: 6,
      img: 'assets/cartes/metier-data_analyst.webp',
      fact: "Avec les dispatchers, ce sont les aiguilleurs du réseau électrique : ils équilibrent 24h/24 la production et la consommation d'électricité en France.",
      desc: "Le stratège des flux. Derrière ses écrans, il analyse d'immenses volumes de données en temps réel pour anticiper les besoins et équilibrer l'offre et la demande en électricité. Il est essentiel pour éviter les coupures et optimiser le réseau intelligent.",
    },
    tech_tht: {
      name: 'Technicien·ne lignes très haute tension', color: 'GREEN', copies: 6,
      img: 'assets/cartes/metier-technicien_tht.webp',
      fact: "Ils grimpent à 30 m de haut pour contrôler les réseaux électriques et prévenir les coupures de courant. Un métier d'aventure !",
      desc: "L'acrobate du réseau électrique. Il intervient sur le terrain, souvent en hauteur sur les pylônes, pour installer, entretenir et réparer les câbles qui transportent l'énergie à travers tout le territoire.",
    },
    charge_concertation: {
      name: 'Chargé·e de concertation', color: 'BROWN', copies: 4,
      img: 'assets/cartes/metier-charge_concert.webp',
      fact: "Ce sont les diplomates des projets énergétiques : ils convainquent habitants et territoires de l'importance des infrastructures d'énergie renouvelable.",
      desc: "Le pont entre les projets et les citoyens. Il va à la rencontre des habitants et des élus locaux pour expliquer les futurs projets énergétiques, écouter les craintes, animer des réunions publiques et trouver des compromis acceptables par tous.",
    },
    inge_biodiversite: {
      name: 'Ingénieur·e biodiversité', color: 'BROWN', copies: 4,
      img: 'assets/cartes/metier-inge_biodiversite.webp',
      fact: "Il s'assure que les installations énergétiques ne menacent pas les espèces locales. Un expert des écosystèmes, indispensable à la transition énergétique.",
      desc: "Le protecteur du vivant. Il est le garant de la préservation de la faune et de la flore lors de l'implantation des projets. Il étudie les écosystèmes sur le terrain et impose des règles strictes pour que les infrastructures ne détruisent pas les habitats naturels.",
    },
  };

  /* ---------- Cartes projet (valeurs = cartes dessinées) ----------
     Paquet : 6 exemplaires de chaque projet de transition, 4 de chaque
     projet d'attractivité (52 cartes). Les projets réalisés restant devant
     les joueurs, un paquet plus petit s'épuise à 5-6 joueurs.
     type 'transition' : baisse le GES, coûte des pièces
     type 'attractivite' : rapporte des pièces, augmente le GES
     jobs : couleurs des cartes métier à défausser pour réaliser le projet */
  const PROJECTS = {
    agrivoltaique: {
      name: 'Centrale agrivoltaïque', prod: true, type: 'transition', cost: 4, gain: 0, ges: -2,
      jobs: ['BLUE', 'GREEN', 'RED'], copies: 6, img: 'assets/cartes/projet-agrivoltaique.webp',
      fact: "Les centrales agrivoltaïques ne sont pas uniquement utiles pour les grandes surfaces, mais aussi pour les jardins !",
    },
    bus_hydrogene: {
      name: 'Bus 100 % hydrogène', type: 'transition', cost: 3, gain: 0, ges: -1,
      jobs: ['BLUE', 'RED'], copies: 6, img: 'assets/cartes/projet-bus-hydr.webp',
      fact: "Ils consomment 65 kWh par kg d'hydrogène produit et offrent une autonomie de 600 km, soit 6 trajets Dijon–Besançon !",
    },
    centrale_nucleaire: {
      name: 'Centrale nucléaire', prod: true, type: 'transition', cost: 0, gain: 0, ges: -4,
      jobs: ['BLUE', 'GREEN', 'RED'], copies: 6, img: 'assets/cartes/projet-centrale.webp',
      fact: "Une centrale peut fournir 1 600 MW d'électricité, soit 20 % de la consommation de la BFC en 2022.",
    },
    chauffage_urbain: {
      name: 'Chauffage urbain', type: 'transition', cost: 3, gain: 0, ges: -1,
      jobs: ['GREEN', 'RED'], copies: 6, img: 'assets/cartes/projet-chauff_urb.webp',
      fact: "À l'utilisation, les réseaux de chaleur urbains sont les plus économiques : ils peuvent permettre des économies de l'ordre de 100 000 euros.",
    },
    parc_eolien: {
      name: 'Parc éolien', prod: true, type: 'transition', cost: 3, gain: 0, ges: -2,
      jobs: ['BROWN', 'RED'], copies: 6, img: 'assets/cartes/projet-eolienne.webp',
      fact: "Contrairement aux idées reçues, les éoliennes ne sont pas si bruyantes : seulement 35 dB à 500 m, contre 80 dB pour une voiture à la même distance !",
    },
    renovation: {
      name: 'Rénovation énergétique', type: 'transition', cost: 3, gain: 0, ges: -3,
      jobs: ['GREEN'], copies: 6, img: 'assets/cartes/projet-renov_ener.webp',
      fact: "Pas besoin de faire des rénovations trop coûteuses : de simples rideaux thermiques vous font faire de belles économies.",
    },
    centre_commercial: {
      name: 'Centre commercial', type: 'attractivite', cost: 3, gain: 7, ges: +3,
      jobs: [], copies: 4, img: 'assets/cartes/projet-centre-comm.webp',
      fact: "La clim et l'éclairage sont leur principale source de consommation. Ils sont responsables d'environ 16 % de la consommation électrique.",
    },
    grand_hotel: {
      name: 'Grand Hôtel *****', type: 'attractivite', cost: 0, gain: 7, ges: +2,
      jobs: ['BLUE'], copies: 4, img: 'assets/cartes/projet-grand_hotel.webp',
      fact: "Grand Hôtel La Cloche de Dijon (MGallery) : 216 euros et 17 kg de CO₂ équivalent la nuit, soit 2× plus qu'un hôtel 3*.",
    },
    fast_fashion: {
      name: 'Magasin de fast-fashion', type: 'attractivite', cost: 0, gain: 8, ges: +4,
      jobs: ['BROWN'], copies: 4, img: 'assets/cartes/projet-shein.webp',
      fact: "L'industrie du textile représente 8 % des émissions de gaz à effet de serre, et la fast-fashion aggrave fortement la situation.",
    },
    ski_indoor: {
      name: 'Piste de ski indoor', type: 'attractivite', cost: 0, gain: 11, ges: +6,
      jobs: ['RED'], copies: 4, img: 'assets/cartes/projet-ski-interieur.webp',
      fact: "Aux Pays-Bas, une station de ski intérieure consomme environ 10 GWh par an, dont « seulement » 25 % sont couverts par des panneaux solaires. Ça refroidit !",
    },
  };

  /* ---------- Cartes aléa ----------
     effect : effets appliqués en fin d'année (voir _applyAlea dans engine.js)
     effectText : la règle affichée ; text : le texte de la carte ;
     fact : le pourquoi (concept) ; src : numéros de la bibliographie du document.
     copies : nombre d'exemplaires dans la pioche. */
  const ALEAS = {
    tornade: {
      name: 'Tornade', copies: 3, img: 'assets/cartes/alea-tornade.webp',
      effect: { coinsAll: -1 },
      effectText: 'Tous les joueurs paient une pièce.',
      fact: "En 1982, une tornade d'une violence rare, avec des vents de 220 km/h, ravageait le village de Levier (Doubs). Avec le réchauffement, de tels phénomènes climatiques se produisent de plus en plus.",
    },
    calme: {
      name: 'Année calme', copies: 7, img: null,
      effect: {},
      effectText: 'Aucun événement cette année.',
      fact: "Pas de catastrophe climatique cette année : profitez-en pour faire avancer vos projets !",
    },
    A1: {
      name: "Crues du Doubs et de la Saône", copies: 1, img: null,
      effect: {"coinsAll": -1},
      effectText: "Tous les joueurs paient 1 pièce.",
      text: "216 000 habitants vivent en zone inondable en Bourgogne-Franche-Comté. Quand le Doubs ou la Saône débordent, routes, usines et réseaux sont touchés : en 1990, une crue proche de la centennale a coûté environ 180 millions d’euros à Belfort-Montbéliard. Tous les joueurs paient une pièce.",
      fact: "Un risque connu n’est pas un risque maîtrisé : même quand on sait où l’eau passe, il faut investir (digues, remise en état, réseaux, assurances) et ce sont les territoires qui paient. C’est la logique de l’adaptation : se préparer à des événements qu’on ne peut plus éviter, en plus de réduire ses émissions. Les crues de janvier 2018 ont d’ailleurs touché de nombreux sites industriels de la région.",
      src: [1, 3, 4, 6],
    },
    A2: {
      name: "Gel tardif sur les vignes", copies: 1, img: null,
      effect: {"coinsAll": -1},
      effectText: "Tous les joueurs paient 1 pièce.",
      text: "La température moyenne de la région a déjà gagné 1,3 °C entre 1959 et 2018. La vigne démarre plus tôt, et les gelées tardives détruisent les bourgeons. Les vignerons doivent s’équiper pour protéger leurs vignes : chacun paie une pièce.",
      fact: "Distingue l’atténuation (réduire les émissions : le jeton GES) de l’adaptation (se préparer à des effets déjà là). Le vignoble bourguignon montre qu’une économie régionale peut dépendre directement du climat.",
      src: [5],
    },
    A3: {
      name: "Sécheresse et chaleur", copies: 1, img: null,
      effect: {"coinsAll": -1},
      effectText: "Tous les joueurs paient 1 pièce.",
      text: "2018, 2020, 2022 et 2023 sont les années les plus chaudes depuis 1959 dans la région. Un habitant sur deux vit dans un territoire très touché par la sécheresse et les éleveurs manquent de fourrage. Chacun paie une pièce pour s’adapter.",
      fact: "La sécheresse est désormais la première cause de reconnaissance de catastrophe naturelle dans la région. L’eau, l’élevage et les forêts deviennent des sujets d’aménagement : on ne peut pas éviter la facture, seulement la préparer.",
      src: [2, 5],
    },
    B: {
      name: "Campagne métiers de la transition", copies: 1, img: null,
      effect: {"drawJobsAll": 1},
      effectText: "Chaque joueur pioche une carte métier.",
      text: "Entreprises, écoles et services de l’emploi multiplient les job datings et les formations en alternance pour attirer vers les métiers de la transition. Les besoins de recrutement sont réels. Chaque joueur pioche une carte métier.",
      fact: "La transition crée des emplois, mais il faut les pourvoir : orientation, formation, attractivité des métiers. Une région industrielle comme la Bourgogne-Franche-Comté doit aussi reconvertir des savoir-faire existants vers de nouveaux métiers.",
      src: [30, 31],
    },
    C: {
      name: "Le prix du carbone", copies: 1, img: null,
      effect: {"payHighestCO2": 2},
      effectText: "Le joueur qui a le plus d’émissions de CO₂ paie 2 pièces.",
      text: "En Europe, les centrales et les grands sites industriels paient pour chaque tonne de CO₂ émise, sur un marché de quotas créé en 2005. Plus on émet, plus on paie : le plus gros émetteur de la table paie une taxe de 2 pièces.",
      fact: "Principe pollueur-payeur : un signal-prix qui rend la décarbonation rentable. La règle est décidée à Bruxelles, mais ressentie dans les usines et dans les budgets locaux. Un second marché, pour le chauffage et les carburants, entrera en vigueur en 2028 : il touchera directement les ménages.",
      src: [9, 10, 11, 12],
    },
    D: {
      name: "Le fonds vert", copies: 1, img: null,
      effect: {"coinsAll": 1},
      effectText: "Chaque joueur gagne 1 pièce.",
      text: "L’État finance les projets des collectivités avec le Fonds vert : bâtiments, éclairage public, biodéchets, protection contre les inondations. La Bourgogne-Franche-Comté en a été la première beneficiaire. Chaque département reçoit une pièce.",
      fact: "La transition coûte d’abord, rapporte ensuite : les territoires dépendent de cofinancements (État, Région, Europe). En un an, la région a obtenu près de 500 projets soutenus pour 77 millions d’euros d’aides, avec un effet levier sur les budgets locaux.",
      src: [5, 13],
    },
    E: {
      name: "Les certificats d’économies d’énergie", copies: 1, img: null,
      effect: {"gainLowestCO2": 1},
      effectText: "Le joueur qui a émis le moins de CO₂ gagne 1 pièce de chaque autre joueur.",
      text: "Les fournisseurs d’énergie ont l’obligation de financer des économies d’énergie. Ce coût est en partie répercuté sur les factures de tous, et les primes récompensent ceux qui agissent. Le département le plus sobre reçoit une pièce de chaque autre.",
      fact: "Mécanisme réel et ancien (depuis 2006) : l’État fixe l’obligation, les fournisseurs la remplissent en finançant des travaux, et le consommateur contribue via sa facture. Il montre que la solidarité financière entre acteurs permet de récompenser ceux qui avancent, et pose la question de qui paie.",
      src: [7, 8],
    },
    F1: {
      name: "Forêts en souffrance", copies: 1, img: null,
      effect: {"ges": 2},
      effectText: "Le jeton GES augmente de 2.",
      text: "Sécheresses et dépérissements frappent les forêts de la région. Une forêt malade absorbe moins de CO₂. Le puits de carbone s’affaiblit et l’objectif s’éloigne : le jeton GES monte de 2.",
      fact: "La planification nationale compte sur les forêts, qui absorbent une partie des émissions, pour atteindre ses objectifs. Quand elles dépérissent, la facture climatique augmente sans que personne n’ait émis davantage. Pour la région, la forêt est à la fois ressource (bois-énergie, bois d’œuvre) et alliée climatique.",
      src: [5],
    },
    F2: {
      name: "La taxe carbone gelée", copies: 1, img: null,
      effect: {"ges": 2},
      effectText: "Le jeton GES augmente de 2.",
      text: "En 2018, la hausse prévue de la taxe carbone sur les carburants est suspendue après la crise des gilets jaunes. Elle reste gelée depuis : sans prix du carbone croissant, le signal pour changer ses habitudes s’affaiblit. Le jeton GES monte de 2.",
      fact: "Une mesure efficace sur le papier échoue si elle est jugée injuste. Dans une région rurale où la voiture est souvent indispensable, l’acceptabilité sociale conditionne la réussite de la transition. D’où l’importance d’accompagner les ménages plutôt que de seulement les taxer.",
      src: [5, 17, 18],
    },
    G1: {
      name: "Le train revient", copies: 1, img: null,
      effect: {"ges": -2},
      effectText: "Le jeton GES baisse de 2.",
      text: "Cheffe de file des mobilités, la Région modernise ses lignes régionales (ligne des Horlogers) et passe commande des premiers trains à hydrogène de France. Moins de voitures, moins de CO₂ : le jeton GES baisse de 2.",
      fact: "Les transports sont le premier poste d’émissions de GES énergétiques de la région. La Région, autorité organisatrice des mobilités, planifie et finance l’offre de trains et de cars avec l’État (contrat de plan État-Région). Le choix de développer le train est une décision politique, pas seulement technique.",
      src: [20, 22, 23, 24, 25, 36],
    },
    G2: {
      name: "La COP régionale", copies: 1, img: null,
      effect: {"ges": -2},
      effectText: "Le jeton GES baisse de 2.",
      text: "État, Région, départements et intercommunalités se réunissent en COP régionale pour fixer ensemble les leviers de baisse des émissions d’ici 2030. Un plan d’actions partagé est adopté : le jeton GES baisse de 2.",
      fact: "La planification écologique descend du national au territoire : chaque région doit prendre sa part (environ 5 % de l’effort national pour la Bourgogne-Franche-Comté). Le SRADDET vise une division par deux des émissions d’ici 2030. Ce qui compte, c’est que tous les niveaux de collectivités s’engagent.",
      src: [5],
    },
    H: {
      name: "Procédures et recours", copies: 1, img: null,
      effect: {},
      effectText: "Il ne se passe rien.",
      text: "Un projet d’énergie renouvelable doit être identifié sur le territoire, concerté avec les habitants, autorisé et raccordé. Les communes définissent désormais des zones d’accélération pour aller plus vite. Cette année, rien ne bouge.",
      fact: "Une transition se joue sur le temps long : planification, concertation, acceptabilité locale. Les zones d’accélération des énergies renouvelables font partie des outils intégrés à la planification régionale.",
      src: [5],
    },
    I: {
      name: "Retombées locales", copies: 1, img: null,
      effect: {"gainPerTransition": 1},
      effectText: "Chaque joueur gagne 1 pièce par projet de transition réalisé.",
      text: "Dans une société d’économie mixte comme Côte-d’Or Énergies, syndicat d’énergie, Région et banques investissent ensemble, et les habitants pourront en devenir actionnaires. Les revenus restent sur le territoire : une pièce par projet de transition réalisé.",
      fact: "Une partie de la valeur reste sur place : revenus pour les collectivités, activité pour les entreprises locales, énergie citoyenne. C’est l’argument qui fait passer la transition de contrainte à opportunité de développement.",
      src: [27, 28],
    },
    J: {
      name: "Passerelles vers les métiers de la transition", copies: 1, img: null,
      effect: {"gainFewestJobs": 2},
      effectText: "Le joueur qui a le moins de cartes métier gagne 2 pièces (en cas d’égalité ceux les plus bas gagnent 2 pieces).",
      text: "Job datings, alternance, partenariats avec France Travail et l’école d’ingénieurs voisine : les entreprises recrutent et reconvertissent d’anciens salariés. Le département qui manque le plus de compétences reçoit un soutien de 2 pièces.",
      fact: "Les entreprises ne trouvent pas toujours les profils qu’il leur faut, et des salariés d’autres secteurs cherchent à se reconvertir. Le rapprochement entre les deux est un enjeu de politique de l’emploi : orientation, formation, passerelles.",
      src: [30],
    },
    K: {
      name: "Les investisseurs suivent", copies: 1, img: null,
      effect: {"gainRichest": 3},
      effectText: "Le joueur qui a le plus de pièces en gagne trois autres.",
      text: "Chaque euro public engagé en entraîne plusieurs privés : au niveau national, 3,6 milliards d’euros du Fonds vert ont mobilisé 24 milliards d’investissements. Les investisseurs préfèrent les territoires déjà solides : le plus riche gagne 3 pièces.",
      fact: "L’argent public attire l’argent privé, mais celui-ci va d’abord vers les territoires qui ont déjà des projets prêts et des finances saines. C’est un effet boule de neige qui peut creuser les inégalités, d’où l’utilité des soutiens de la carte L.",
      src: [13],
    },
    L: {
      name: "Ingénierie en renfort", copies: 1, img: null,
      effect: {"drawPoorest": 2},
      effectText: "Le joueur qui a le moins de pièces pioche 2 cartes métier.",
      text: "Les petites collectivités manquent d’ingénieurs pour monter leurs dossiers. L’ADEME, la Région et l’État mettent à disposition des animateurs et de l’ingénierie, gratuitement. Le département le plus fragile reçoit 2 cartes métier.",
      fact: "L’inégalité des territoires est aussi une inégalité de moyens humains. Le soutien public ne se limite pas à l’argent : il fournit de l’expertise, essentielle pour les petites communes qui n’auraient pas pu prétendre seules à certaines aides.",
      src: [5, 29],
    },
    M: {
      name: "Les syndicats d’énergie s’allient", copies: 1, img: null,
      effect: {"passProjectLeft": true},
      effectText: "Chaque joueur donne une carte projet au joueur à sa gauche.",
      text: "Les huit syndicats d’énergie de la région s’allient et créent des sociétés communes pour porter des projets qu’une commune ne peut mener seule. Un projet change de main : chaque joueur transmet une carte projet à son voisin de gauche.",
      fact: "Mutualiser, c’est faire à plusieurs ce qu’on ne peut pas faire seul : moyens d’ingénierie, financements, achats groupés. Les syndicats départementaux d’énergie sont des acteurs peu connus mais majeurs de la transition locale. Dans le jeu, on donne peut-être le projet dont on a besoin.",
      src: [26, 27, 28],
    },
    N: {
      name: "L’amortisseur électricité", copies: 1, img: null,
      effect: {"skipTax": true},
      effectText: "Ce tour, la taxe ne s’applique pas : personne ne paie les 2 pièces de fin de tour.",
      text: "Face à la flambée des prix, l’État aide les collectivités à payer leurs factures d’énergie : un filet de sécurité de 430 millions d’euros en 2022, puis près de 2,5 milliards avec l’amortisseur en 2023. Personne ne paie les dépenses de fin de tour.",
      fact: "Réponse d’urgence qui protège les budgets locaux sans régler la dépendance aux énergies importées. C’est aussi un coût pour l’État, et les mesures sont temporaires : cela illustre que la transition se finance aussi en période de crise.",
      src: [16],
    },
    O: {
      name: "Flambée des prix de l’énergie", copies: 1, img: null,
      effect: {"tax": 3},
      effectText: "Ce tour, la taxe vaut 3 pièces au lieu de 2.",
      text: "Gaz, carburants, électricité : les prix s’envolent, et la facture des écoles, des routes et des transports aussi. Dans une région rurale où l’on roule beaucoup, le budget des départements est mis à mal : 3 pièces de dépenses en fin de tour.",
      fact: "Dépendance aux énergies fossiles importées et volatilité des prix : les territoires ruraux où la voiture domine sont les plus exposés. Produire localement (bois, solaire, biogaz) et consommer moins protègent des chocs de prix.",
      src: [16, 36],
    },
    X1: {
      name: "L’hydrogène à l’essai", copies: 1, img: null,
      effect: {"discountNextProject": 1},
      effectText: "Le prochain projet réalisé par chaque joueur coûte 1 pièce de moins.",
      text: "Labellisée « Territoire hydrogène » depuis 2016, la région s’appuie sur les travaux de l’UTBM sur la pile à combustible et a commandé des trains à hydrogène. Technologie prometteuse mais coûteuse : l’État et la Région financent les premiers projets.",
      fact: "Cycle de vie d’une innovation : recherche locale, démonstration, soutien public, puis passage à l’échelle. Une technologie ne change pas tout à elle seule, et la filière connaît des hésitations.",
      src: [21, 23, 24],
    },
    X2: {
      name: "Belfort recrute dans l’énergie", copies: 1, img: null,
      effect: {"swapJobsAll": 1},
      effectText: "Chaque joueur défausse une carte métier et en pioche une.",
      text: "À Belfort, le rachat des turbines Arabelle par EDF en 2024 relance le site : 350 millions d’euros d’investissement annoncés et des centaines d’embauches. Des anciens salariés de l’automobile se reconvertissent : chacun renouvelle une carte métier.",
      fact: "Les métiers de l’énergie évoluent : un savoir-faire industriel local peut être redéployé vers de nouveaux marchés, mais les emplois ne se créent pas toujours là où d’autres disparaissent. D’où le besoin de formation et d’accompagnement (reconversion).",
      src: [30, 31, 32],
    },
    Y1: {
      name: "Le réseau électrique est saturé", copies: 1, img: null,
      effect: {"surchargeNextProduction": 1},
      effectText: "pour le tour suivant, le prochain projet de production d’énergie réalisé coûte 1 pièce de plus.",
      text: "Produire de l’énergie ne suffit pas, il faut la raccorder. Le schéma régional prévoit 5,4 GW d’accueil et 523 millions d’euros de travaux, mais certains postes sont déjà saturés. Les projets attendent : le prochain coûte une pièce de plus.",
      fact: "Les énergies renouvelables dépendent des réseaux. Les travaux de raccordement sont planifiés à l’échelle de la région et financés en partie par les porteurs de projets, ce qui peut freiner ou renchérir les projets des territoires les plus sollicités.",
      src: [33, 34, 35],
    },
    Y2: {
      name: "Le robinet du fonds vert se resserre", copies: 1, img: null,
      effect: {"coinsAll": -1},
      effectText: "Chaque joueur perd 1 pièce.",
      text: "De 2,5 milliards d’euros en 2024, le Fonds vert tombe à 1,15 milliard en 2025, puis à 650 millions dans le budget 2026. Des projets locaux sont décalés ou abandonnés : chaque département perd une pièce.",
      fact: "La transition dépend de décisions budgétaires nationales qui peuvent changer d’une année à l’autre. Pour une collectivité, l’instabilité des financements rend la planification de long terme plus risquée.",
      src: [13, 14, 15],
    },
    Y3: {
      name: "La convention citoyenne régionale", copies: 1, img: null,
      effect: {"drawProjectsAll": 1},
      effectText: "Chaque joueur pioche une carte projet.",
      text: "Après avoir déclaré l’urgence climatique en 2021, la Région réunit une convention citoyenne. Son cadre d’action est voté début 2025. Les habitants proposent des projets : chaque joueur pioche une carte projet.",
      fact: "La transition ne se décide pas seulement d’en haut : des citoyens tirés au sort délibèrent et formulent des propositions, que les élus adoptent ou non. C’est un levier d’acceptabilité sociale.",
      src: [5, 21],
    },
  };

  /* ---------- Départements (positions sur la carte, en %) ---------- */
  const DEPARTMENTS = [
    { id: 'cote_dor', code: '21',      name: "Côte-d'Or",            x: 45.8, y: 40.0 },
    { id: 'doubs', code: '25',         name: 'Doubs',                x: 82.0, y: 50.6 },
    { id: 'saone_loire', code: '71',   name: 'Saône-et-Loire',       x: 41.7, y: 73.0 },
    { id: 'yonne', code: '89',         name: 'Yonne',                x: 15.6, y: 22.4 },
    { id: 'jura', code: '39',          name: 'Jura',                 x: 72.0, y: 68.0 },
    { id: 'nievre', code: '58',        name: 'Nièvre',               x: 13.5, y: 53.0 },
    { id: 'haute_saone', code: '70',   name: 'Haute-Saône',          x: 78.0, y: 33.0 },
    { id: 'belfort', code: '90',       name: 'Territoire de Belfort', x: 92.0, y: 40.0 },
  ];

  /* ---------- Liens ---------- */
  const LINKS = {
    onisep: 'https://q.me-qr.com/q12inh79',  // QR code du livret de règles
    // Lien du questionnaire : remplacer par le lien « Envoyer » de Google Forms
    questionnaire: 'https://docs.google.com/forms/d/1g-Wdo2hgzPJszbR_TtdymHaxkUX9rv-T9lIiRNW915A/viewform',
    contact: 'mailto:jeux.haute.tension@gmail.com',
  };

  const DATA = { CONFIG, PRESETS, COLORS, COLOR_ORDER, JOBS, PROJECTS, ALEAS, DEPARTMENTS, LINKS };
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
  else root.HT_DATA = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
