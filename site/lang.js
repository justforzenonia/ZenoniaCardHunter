// THE WEBSITE'S LANGUAGE (2026-12-02, the user: "just the webpage build it, it ask for language and remembers it after that").
// tools/build_site.py copies this to site/lang.js. On the first visit a card asks which language to read the page in (the
// device's own language is lit first). The choice is kept in this browser and the card never asks again; the 🌐 button in the
// top bar changes it. It is kept in the game's own settings too (localStorage 'zch_settings': lang, langPicked), because the
// game in play/ is on the same site: a player who chose here plays in that language and is not asked again in the game.
// A language the page doesn't have: the browser's own "Translate this page" still works (the page never blocks it).
// Each piece of text is an element with data-t="key" (its HTML is replaced); data-t-title sets a title. The game's own
// words for its places and screens (Black Hole, Farm Board, Cozy mode, Send hero, Settings) are the ones in assets/lang/.
(function () {
  var LANGS = [['en', 'English', ''], ['es', 'Español', 'Spanish'], ['pt', 'Português', 'Portuguese'], ['fr', 'Français', 'French'],
    ['de', 'Deutsch', 'German'], ['fil', 'Filipino', 'Filipino'], ['ja', '日本語', 'Japanese'], ['vi', 'Tiếng Việt', 'Vietnamese']];
  var T = {
    en: {
      nav_play: 'Play', nav_guide: 'How to Play', nav_cards: 'Cards', nav_android: 'Android', nav_community: 'Community', lang_btn: 'Language',
      srv: 'Server', srv_title: 'Online co-op, the market and hero codes run on this server', srv_on: 'Server online', srv_wake: 'Server waking up…', srv_down: 'Server down',
      tag: 'Hunt monsters. <b>Steal their cards.</b> Fight with them. Then go home and sleep under the lanterns.',
      play: 'Play now · no download', played: '{n} played', downloaded: '{n} downloaded', playing: '{n} playing now',
      b_free: '✓ Free', b_noads: '✓ No ads', b_nomoney: '✓ No real money, ever', apk: 'Get the Android app', discord: 'Join the Discord',
      works: 'Works on PC, tablets and phones (turn the phone sideways) · Your hero is saved on your own device', reel_cap: 'live from the game',
      feat_h: 'What you can do', feat_lead: 'Hunt monsters for their cards, build a deck that fits how you fight, and grow from a nobody into a legend at your own pace.',
      c1h: 'Collect and build', c1p: 'Every monster drops cards. Build decks, fuse them, find combos and level up skills that change how you fight.',
      c2h: 'Co-op with friends', c2p: 'Up to four heroes in one world. More players means tougher monsters. Join with a 4-letter code.',
      c3h: 'Black Holes and raids', c3p: 'Rifts tear open in the fields. Step inside for bosses, take on raids, climb the tower and test yourself in the arena.',
      c4h: 'Summon', c4p: 'Spin the crystal machine for rare cards with coins you earn by playing. No real money, ever.',
      c5h: 'Ki and the Ki Bomb', c5p: 'Learn Ki, then hold to gather a giant sphere through four levels of charge and hurl it. Every hit is a critical.',
      c6h: 'Hit the road', c6p: 'Unlock a car on the Farm Board and drive the Wilds at more than twice walking speed. Drift the corners, honk the horn, park anywhere.',
      c7h: 'A home to come back to', c7p: 'Grow crops, raise animals, cook meals and decorate. A calm place to end the night.',
      c8h: 'Slow moments', c8p: 'Fishing, campfires, a diary and a photo album. Cozy mode keeps everything gentle when you want to relax.',
      learn_h: 'New here?', learn_lead: 'The guide walks you through the controls, combat, your deck, the farm and online co-op, with pictures from the game. The card list shows every card, its spell and its passive.',
      guide_btn: 'How to Play', cards_btn: 'Card List', trailer_h: 'Trailer',
      and_h: 'Play on your phone', and_lead: 'Play right in your phone\'s browser with no install (choose "Add to Home Screen" in the browser menu to keep it like an app), or get the Android app.',
      step1: 'On your Android phone, tap <strong>Get the Android app</strong> above to download it.',
      step2: 'Open the downloaded file. Android asks to allow installs from your browser: allow it this once.',
      step3: 'Tap <strong>Install</strong>, then open Zenonia Card Hunters. It plays sideways, full screen.',
      and_note: 'The app isn\'t on the Play Store, so Android shows a warning: that\'s normal for apps installed from a website. Your hero in the app is separate from the browser one; use <em>Send Hero</em> in Settings to move it across.',
      com_h: 'Community', com_lead: 'Share ideas for the game, report bugs, find people to play co-op with and show off your best cards. The Discord has a forum for each.',
      f_version: 'version', f_guide: 'How to Play', f_cards: 'Card list',
      f_legal: 'An unofficial, free fan game made for fun. Not affiliated with or endorsed by Gamevil or Com2uS. Zenonia and its original art and music belong to their owners.',
      pick: 'Choose your language', pick_note: 'You can change it any time with the 🌐 button at the top.'
    },
    es: {
      nav_play: 'Jugar', nav_guide: 'Cómo jugar', nav_cards: 'Cartas', nav_android: 'Android', nav_community: 'Comunidad', lang_btn: 'Idioma',
      srv: 'Servidor', srv_title: 'El cooperativo en línea, el mercado y los códigos de héroe funcionan en este servidor', srv_on: 'Servidor en línea', srv_wake: 'El servidor se está despertando…', srv_down: 'Servidor caído',
      tag: 'Caza monstruos. <b>Róbales sus cartas.</b> Lucha con ellas. Luego vuelve a casa y duerme bajo los farolillos.',
      play: 'Jugar ahora · sin descargas', played: '{n} han jugado', downloaded: '{n} descargas', playing: '{n} jugando ahora',
      b_free: '✓ Gratis', b_noads: '✓ Sin anuncios', b_nomoney: '✓ Nunca con dinero real', apk: 'Descarga la app de Android', discord: 'Únete al Discord',
      works: 'Funciona en PC, tabletas y móviles (gira el móvil en horizontal) · Tu héroe se guarda en tu propio dispositivo', reel_cap: 'en directo desde el juego',
      feat_h: 'Qué puedes hacer', feat_lead: 'Caza monstruos para conseguir sus cartas, arma un mazo a tu manera de luchar y pasa de ser un don nadie a una leyenda a tu propio ritmo.',
      c1h: 'Colecciona y construye', c1p: 'Cada monstruo suelta cartas. Arma mazos, fusiónalas, descubre combos y sube de nivel habilidades que cambian tu forma de luchar.',
      c2h: 'Cooperativo con amigos', c2p: 'Hasta cuatro héroes en un mismo mundo. Más jugadores, monstruos más duros. Únete con un código de 4 letras.',
      c3h: 'Agujeros negros e incursiones', c3p: 'Se abren grietas en los campos. Entra a por jefes, afronta incursiones, sube a la torre y ponte a prueba en la arena.',
      c4h: 'Invocar', c4p: 'Gira la máquina de cristal para conseguir cartas raras con monedas que ganas jugando. Nunca con dinero real.',
      c5h: 'El Ki y la Bomba Ki', c5p: 'Aprende Ki y mantén pulsado para reunir una esfera gigante en cuatro niveles de carga y lánzala. Cada golpe es crítico.',
      c6h: 'A la carretera', c6p: 'Desbloquea un coche en el Tablón de la granja y recorre las Tierras Salvajes a más del doble de la velocidad a pie. Derrapa en las curvas, toca el claxon y aparca donde quieras.',
      c7h: 'Un hogar al que volver', c7p: 'Cultiva, cría animales, cocina y decora. Un lugar tranquilo para terminar la noche.',
      c8h: 'Momentos tranquilos', c8p: 'Pesca, hogueras, un diario y un álbum de fotos. El modo tranquilo lo mantiene todo suave cuando quieres relajarte.',
      learn_h: '¿Eres nuevo?', learn_lead: 'La guía te enseña los controles, el combate, tu mazo, la granja y el cooperativo en línea, con imágenes del juego. La lista de cartas muestra cada carta, su hechizo y su pasiva.',
      guide_btn: 'Cómo jugar', cards_btn: 'Lista de cartas', trailer_h: 'Tráiler',
      and_h: 'Juega en tu móvil', and_lead: 'Juega directamente en el navegador del móvil sin instalar nada (elige "Añadir a pantalla de inicio" en el menú del navegador para tenerlo como una app), o descarga la app de Android.',
      step1: 'En tu móvil Android, toca <strong>Descarga la app de Android</strong> arriba para descargarla.',
      step2: 'Abre el archivo descargado. Android te pedirá permitir instalaciones desde tu navegador: permítelo esta vez.',
      step3: 'Toca <strong>Instalar</strong> y abre Zenonia Card Hunters. Se juega en horizontal y a pantalla completa.',
      and_note: 'La app no está en Play Store, así que Android muestra un aviso: es normal en las apps instaladas desde una web. Tu héroe en la app es distinto del del navegador; usa <em>Enviar héroe</em> en Ajustes para pasarlo de uno a otro.',
      com_h: 'Comunidad', com_lead: 'Comparte ideas para el juego, informa de errores, busca gente para jugar en cooperativo y presume de tus mejores cartas. El Discord tiene un foro para cada cosa.',
      f_version: 'versión', f_guide: 'Cómo jugar', f_cards: 'Lista de cartas',
      f_legal: 'Un juego de fans no oficial y gratuito, hecho por diversión. No está afiliado ni respaldado por Gamevil ni Com2uS. Zenonia y su arte y música originales pertenecen a sus dueños.',
      pick: 'Elige tu idioma', pick_note: 'Puedes cambiarlo cuando quieras con el botón 🌐 de arriba.'
    },
    pt: {
      nav_play: 'Jogar', nav_guide: 'Como jogar', nav_cards: 'Cartas', nav_android: 'Android', nav_community: 'Comunidade', lang_btn: 'Idioma',
      srv: 'Servidor', srv_title: 'O cooperativo online, o mercado e os códigos de herói funcionam neste servidor', srv_on: 'Servidor online', srv_wake: 'Servidor acordando…', srv_down: 'Servidor fora do ar',
      tag: 'Cace monstros. <b>Roube as cartas deles.</b> Lute com elas. Depois volte para casa e durma sob as lanternas.',
      play: 'Jogar agora · sem download', played: '{n} jogaram', downloaded: '{n} downloads', playing: '{n} jogando agora',
      b_free: '✓ Grátis', b_noads: '✓ Sem anúncios', b_nomoney: '✓ Nunca com dinheiro real', apk: 'Baixe o app para Android', discord: 'Entre no Discord',
      works: 'Funciona em PC, tablets e celulares (vire o celular na horizontal) · Seu herói fica salvo no seu próprio aparelho', reel_cap: 'ao vivo do jogo',
      feat_h: 'O que você pode fazer', feat_lead: 'Cace monstros pelas cartas deles, monte um deck do seu jeito de lutar e cresça de um zé-ninguém até virar uma lenda, no seu ritmo.',
      c1h: 'Colecione e monte', c1p: 'Todo monstro solta cartas. Monte decks, funda cartas, descubra combos e evolua habilidades que mudam seu jeito de lutar.',
      c2h: 'Cooperativo com amigos', c2p: 'Até quatro heróis no mesmo mundo. Mais jogadores, monstros mais fortes. Entre com um código de 4 letras.',
      c3h: 'Buracos negros e raides', c3p: 'Fendas se abrem nos campos. Entre para enfrentar chefes, encare raides, suba a torre e se teste na arena.',
      c4h: 'Invocar', c4p: 'Gire a máquina de cristal por cartas raras com moedas que você ganha jogando. Nunca com dinheiro real.',
      c5h: 'O Ki e a Bomba Ki', c5p: 'Aprenda Ki, depois segure para juntar uma esfera gigante em quatro níveis de carga e arremesse. Todo acerto é crítico.',
      c6h: 'Pé na estrada', c6p: 'Desbloqueie um carro no Quadro da fazenda e cruze as Terras Selvagens a mais do dobro da velocidade a pé. Derrape nas curvas, buzine e estacione onde quiser.',
      c7h: 'Um lar para voltar', c7p: 'Plante, crie animais, cozinhe e decore. Um lugar calmo para terminar a noite.',
      c8h: 'Momentos tranquilos', c8p: 'Pesca, fogueiras, um diário e um álbum de fotos. O modo aconchego deixa tudo suave quando você quer relaxar.',
      learn_h: 'Novo por aqui?', learn_lead: 'O guia mostra os controles, o combate, seu deck, a fazenda e o cooperativo online, com imagens do jogo. A lista de cartas mostra cada carta, seu feitiço e sua passiva.',
      guide_btn: 'Como jogar', cards_btn: 'Lista de cartas', trailer_h: 'Trailer',
      and_h: 'Jogue no celular', and_lead: 'Jogue direto no navegador do celular, sem instalar (escolha "Adicionar à tela inicial" no menu do navegador para ter como um app), ou baixe o app para Android.',
      step1: 'No seu celular Android, toque em <strong>Baixe o app para Android</strong> acima para baixá-lo.',
      step2: 'Abra o arquivo baixado. O Android pede para permitir instalações pelo navegador: permita só desta vez.',
      step3: 'Toque em <strong>Instalar</strong> e abra o Zenonia Card Hunters. Ele roda na horizontal, em tela cheia.',
      and_note: 'O app não está na Play Store, então o Android mostra um aviso: é normal para apps instalados de um site. Seu herói no app é separado do herói do navegador; use <em>Enviar herói</em> nas Configurações para levá-lo de um para o outro.',
      com_h: 'Comunidade', com_lead: 'Dê ideias para o jogo, relate bugs, ache gente para jogar no cooperativo e mostre suas melhores cartas. O Discord tem um fórum para cada coisa.',
      f_version: 'versão', f_guide: 'Como jogar', f_cards: 'Lista de cartas',
      f_legal: 'Um jogo de fã não oficial e gratuito, feito por diversão. Não é afiliado nem endossado pela Gamevil ou pela Com2uS. Zenonia e sua arte e música originais pertencem aos seus donos.',
      pick: 'Escolha seu idioma', pick_note: 'Você pode mudar quando quiser no botão 🌐 lá em cima.'
    },
    fr: {
      nav_play: 'Jouer', nav_guide: 'Comment jouer', nav_cards: 'Cartes', nav_android: 'Android', nav_community: 'Communauté', lang_btn: 'Langue',
      srv: 'Serveur', srv_title: 'La coop en ligne, le marché et les codes de héros passent par ce serveur', srv_on: 'Serveur en ligne', srv_wake: 'Le serveur se réveille…', srv_down: 'Serveur hors ligne',
      tag: 'Chassez des monstres. <b>Volez-leur leurs cartes.</b> Combattez avec. Puis rentrez dormir sous les lanternes.',
      play: 'Jouer maintenant · sans téléchargement', played: '{n} ont joué', downloaded: '{n} téléchargements', playing: '{n} en train de jouer',
      b_free: '✓ Gratuit', b_noads: '✓ Sans publicité', b_nomoney: '✓ Jamais d\'argent réel', apk: 'Télécharger l\'appli Android', discord: 'Rejoindre le Discord',
      works: 'Fonctionne sur PC, tablettes et téléphones (tournez le téléphone à l\'horizontale) · Votre héros est sauvegardé sur votre propre appareil', reel_cap: 'en direct du jeu',
      feat_h: 'Ce que vous pouvez faire', feat_lead: 'Chassez des monstres pour leurs cartes, construisez un deck qui colle à votre façon de vous battre, et passez d\'inconnu à légende à votre rythme.',
      c1h: 'Collectionner et construire', c1p: 'Chaque monstre lâche des cartes. Construisez des decks, fusionnez-les, trouvez des combos et améliorez des compétences qui changent votre façon de combattre.',
      c2h: 'Coop entre amis', c2p: 'Jusqu\'à quatre héros dans un même monde. Plus de joueurs, des monstres plus coriaces. Rejoignez avec un code de 4 lettres.',
      c3h: 'Trous noirs et raids', c3p: 'Des failles s\'ouvrent dans les champs. Entrez affronter des boss, lancez-vous dans des raids, gravissez la tour et mesurez-vous dans l\'arène.',
      c4h: 'Invocation', c4p: 'Faites tourner la machine de cristal pour des cartes rares, avec des pièces gagnées en jouant. Jamais d\'argent réel.',
      c5h: 'Le Ki et la Bombe de Ki', c5p: 'Apprenez le Ki, puis maintenez pour former une sphère géante sur quatre niveaux de charge et lancez-la. Chaque coup est critique.',
      c6h: 'En route', c6p: 'Débloquez une voiture au Tableau de la ferme et parcourez les Contrées sauvages à plus de deux fois la vitesse de marche. Dérapez dans les virages, klaxonnez, garez-vous où vous voulez.',
      c7h: 'Un foyer où revenir', c7p: 'Cultivez, élevez des animaux, cuisinez et décorez. Un endroit calme pour finir la soirée.',
      c8h: 'Moments paisibles', c8p: 'Pêche, feux de camp, un journal et un album photo. Le mode douillet garde tout en douceur quand vous voulez vous détendre.',
      learn_h: 'Nouveau ici ?', learn_lead: 'Le guide vous montre les commandes, le combat, votre deck, la ferme et la coop en ligne, avec des images du jeu. La liste des cartes montre chaque carte, son sort et son passif.',
      guide_btn: 'Comment jouer', cards_btn: 'Liste des cartes', trailer_h: 'Bande-annonce',
      and_h: 'Jouer sur téléphone', and_lead: 'Jouez directement dans le navigateur de votre téléphone, sans installation (choisissez « Ajouter à l\'écran d\'accueil » dans le menu du navigateur pour le garder comme une appli), ou téléchargez l\'appli Android.',
      step1: 'Sur votre téléphone Android, touchez <strong>Télécharger l\'appli Android</strong> ci-dessus.',
      step2: 'Ouvrez le fichier téléchargé. Android demande d\'autoriser les installations depuis votre navigateur : autorisez-le cette fois.',
      step3: 'Touchez <strong>Installer</strong>, puis ouvrez Zenonia Card Hunters. Il se joue à l\'horizontale, en plein écran.',
      and_note: 'L\'appli n\'est pas sur le Play Store, donc Android affiche un avertissement : c\'est normal pour une appli installée depuis un site. Votre héros dans l\'appli est distinct de celui du navigateur ; utilisez <em>Envoyer le héros</em> dans les Paramètres pour le transférer.',
      com_h: 'Communauté', com_lead: 'Proposez des idées pour le jeu, signalez des bugs, trouvez des partenaires de coop et montrez vos plus belles cartes. Le Discord a un forum pour chaque sujet.',
      f_version: 'version', f_guide: 'Comment jouer', f_cards: 'Liste des cartes',
      f_legal: 'Un jeu de fan non officiel et gratuit, fait pour le plaisir. Sans lien avec Gamevil ou Com2uS et non approuvé par eux. Zenonia ainsi que ses graphismes et musiques d\'origine appartiennent à leurs propriétaires.',
      pick: 'Choisissez votre langue', pick_note: 'Vous pouvez la changer à tout moment avec le bouton 🌐 en haut.'
    },
    de: {
      nav_play: 'Spielen', nav_guide: 'Anleitung', nav_cards: 'Karten', nav_android: 'Android', nav_community: 'Community', lang_btn: 'Sprache',
      srv: 'Server', srv_title: 'Online-Koop, der Markt und Heldencodes laufen über diesen Server', srv_on: 'Server online', srv_wake: 'Server wird geweckt…', srv_down: 'Server offline',
      tag: 'Jage Monster. <b>Stiehl ihre Karten.</b> Kämpfe mit ihnen. Dann geh nach Hause und schlaf unter den Laternen.',
      play: 'Jetzt spielen · ohne Download', played: '{n} haben gespielt', downloaded: '{n} Downloads', playing: '{n} spielen gerade',
      b_free: '✓ Kostenlos', b_noads: '✓ Keine Werbung', b_nomoney: '✓ Niemals Echtgeld', apk: 'Android-App holen', discord: 'Dem Discord beitreten',
      works: 'Läuft auf PC, Tablets und Handys (Handy quer halten) · Dein Held wird auf deinem eigenen Gerät gespeichert', reel_cap: 'live aus dem Spiel',
      feat_h: 'Was du tun kannst', feat_lead: 'Jage Monster für ihre Karten, bau ein Deck, das zu deinem Kampfstil passt, und werde in deinem eigenen Tempo vom Niemand zur Legende.',
      c1h: 'Sammeln und bauen', c1p: 'Jedes Monster lässt Karten fallen. Baue Decks, fusioniere Karten, entdecke Kombos und verbessere Fähigkeiten, die deinen Kampfstil verändern.',
      c2h: 'Koop mit Freunden', c2p: 'Bis zu vier Helden in einer Welt. Mehr Spieler heißt stärkere Monster. Beitreten mit einem Code aus 4 Buchstaben.',
      c3h: 'Schwarze Löcher und Raids', c3p: 'Auf den Feldern reißen Risse auf. Geh hinein zu Bossen, stell dich Raids, erklimm den Turm und beweise dich in der Arena.',
      c4h: 'Beschwören', c4p: 'Dreh die Kristallmaschine für seltene Karten, mit Münzen, die du beim Spielen verdienst. Niemals Echtgeld.',
      c5h: 'Ki und die Ki-Bombe', c5p: 'Lerne Ki, dann halte gedrückt, um über vier Ladestufen eine riesige Kugel zu sammeln, und schleudere sie. Jeder Treffer ist kritisch.',
      c6h: 'Ab auf die Straße', c6p: 'Schalte am Hofbrett ein Auto frei und fahr mit mehr als doppeltem Gehtempo durch die Wildnis. Drifte durch Kurven, hup und park, wo du willst.',
      c7h: 'Ein Zuhause zum Heimkommen', c7p: 'Baue Feldfrüchte an, züchte Tiere, koche und richte ein. Ein ruhiger Ort, um den Abend ausklingen zu lassen.',
      c8h: 'Ruhige Momente', c8p: 'Angeln, Lagerfeuer, ein Tagebuch und ein Fotoalbum. Der gemütliche Modus hält alles sanft, wenn du entspannen willst.',
      learn_h: 'Neu hier?', learn_lead: 'Die Anleitung zeigt dir Steuerung, Kampf, dein Deck, den Hof und den Online-Koop, mit Bildern aus dem Spiel. Die Kartenliste zeigt jede Karte, ihren Zauber und ihre Passive.',
      guide_btn: 'Anleitung', cards_btn: 'Kartenliste', trailer_h: 'Trailer',
      and_h: 'Auf dem Handy spielen', and_lead: 'Spiel direkt im Browser deines Handys, ohne Installation (wähle im Browsermenü „Zum Startbildschirm hinzufügen“, um es wie eine App zu behalten), oder hol dir die Android-App.',
      step1: 'Tippe auf deinem Android-Handy oben auf <strong>Android-App holen</strong>, um sie herunterzuladen.',
      step2: 'Öffne die heruntergeladene Datei. Android fragt, ob Installationen aus deinem Browser erlaubt sind: erlaube es dieses eine Mal.',
      step3: 'Tippe auf <strong>Installieren</strong> und öffne dann Zenonia Card Hunters. Es läuft quer und im Vollbild.',
      and_note: 'Die App ist nicht im Play Store, darum zeigt Android eine Warnung: Das ist bei Apps von einer Website normal. Dein Held in der App ist getrennt von dem im Browser; mit <em>Held senden</em> in den Einstellungen bringst du ihn rüber.',
      com_h: 'Community', com_lead: 'Teile Ideen für das Spiel, melde Fehler, finde Leute für den Koop und zeig deine besten Karten. Im Discord gibt es für alles ein eigenes Forum.',
      f_version: 'Version', f_guide: 'Anleitung', f_cards: 'Kartenliste',
      f_legal: 'Ein inoffizielles, kostenloses Fanspiel, aus Spaß gemacht. Nicht mit Gamevil oder Com2uS verbunden und nicht von ihnen unterstützt. Zenonia sowie seine originale Grafik und Musik gehören ihren Eigentümern.',
      pick: 'Wähle deine Sprache', pick_note: 'Du kannst sie jederzeit oben mit dem 🌐-Knopf ändern.'
    },
    fil: {
      nav_play: 'Maglaro', nav_guide: 'Paano Maglaro', nav_cards: 'Mga Card', nav_android: 'Android', nav_community: 'Komunidad', lang_btn: 'Wika',
      srv: 'Server', srv_title: 'Dito tumatakbo ang online co-op, ang market at ang mga hero code', srv_on: 'Online ang server', srv_wake: 'Ginigising ang server…', srv_down: 'Down ang server',
      tag: 'Manghuli ng mga halimaw. <b>Nakawin ang kanilang mga card.</b> Lumaban gamit ang mga ito. Saka umuwi at matulog sa ilalim ng mga parol.',
      play: 'Maglaro na · walang download', played: '{n} ang naglaro', downloaded: '{n} ang nag-download', playing: '{n} ang naglalaro ngayon',
      b_free: '✓ Libre', b_noads: '✓ Walang ads', b_nomoney: '✓ Walang totoong pera, kailanman', apk: 'Kunin ang Android app', discord: 'Sumali sa Discord',
      works: 'Gumagana sa PC, tablet at phone (ipatagilid ang phone) · Naka-save ang iyong hero sa sarili mong device', reel_cap: 'live mula sa laro',
      feat_h: 'Ang puwede mong gawin', feat_lead: 'Manghuli ng mga halimaw para sa kanilang mga card, bumuo ng deck na bagay sa istilo mo ng paglaban, at umangat mula sa wala hanggang maging alamat, sa sarili mong bilis.',
      c1h: 'Mangolekta at bumuo', c1p: 'Bawat halimaw ay naghuhulog ng mga card. Bumuo ng mga deck, pagsamahin ang mga ito, tumuklas ng mga combo at mag-level up ng mga skill na nagbabago sa paraan ng iyong paglaban.',
      c2h: 'Co-op kasama ang mga kaibigan', c2p: 'Hanggang apat na hero sa iisang mundo. Mas maraming manlalaro, mas malalakas na halimaw. Sumali gamit ang 4-letrang code.',
      c3h: 'Mga Black Hole at raid', c3p: 'Bumubukas ang mga rift sa mga parang. Pumasok para sa mga boss, harapin ang mga raid, akyatin ang tore at subukin ang sarili sa arena.',
      c4h: 'Summon', c4p: 'Paikutin ang crystal machine para sa mga bihirang card gamit ang mga coin na kinikita mo sa paglalaro. Walang totoong pera, kailanman.',
      c5h: 'Ki at ang Ki Bomb', c5p: 'Matuto ng Ki, saka pindutin nang matagal para mag-ipon ng higanteng bola sa apat na antas ng charge at ihagis ito. Critical ang bawat tama.',
      c6h: 'Sa kalsada', c6p: 'I-unlock ang kotse sa Farm Board at bumiyahe sa Wilds nang higit sa dobleng bilis ng paglalakad. Mag-drift sa mga kanto, bumusina, at pumarada kahit saan.',
      c7h: 'Isang tahanang mauuwian', c7p: 'Magtanim, mag-alaga ng hayop, magluto at magdekorasyon. Isang tahimik na lugar para tapusin ang gabi.',
      c8h: 'Mga payapang sandali', c8p: 'Pangingisda, siga, isang diary at isang photo album. Pinapanatiling banayad ng cozy mode ang lahat kapag gusto mong mag-relax.',
      learn_h: 'Bago ka rito?', learn_lead: 'Ipinapakita ng gabay ang mga kontrol, ang laban, ang iyong deck, ang farm at ang online co-op, may mga larawan mula sa laro. Ipinapakita ng listahan ng card ang bawat card, ang spell nito at ang passive nito.',
      guide_btn: 'Paano Maglaro', cards_btn: 'Listahan ng Card', trailer_h: 'Trailer',
      and_h: 'Maglaro sa iyong phone', and_lead: 'Maglaro mismo sa browser ng iyong phone nang walang install (piliin ang "Add to Home Screen" sa menu ng browser para magamit itong parang app), o kunin ang Android app.',
      step1: 'Sa iyong Android phone, i-tap ang <strong>Kunin ang Android app</strong> sa itaas para i-download ito.',
      step2: 'Buksan ang na-download na file. Hihingi ang Android ng pahintulot na mag-install mula sa iyong browser: payagan ito ngayong minsan.',
      step3: 'I-tap ang <strong>Install</strong>, saka buksan ang Zenonia Card Hunters. Patagilid at full screen ang laro.',
      and_note: 'Wala sa Play Store ang app, kaya may babala ang Android: normal iyon sa mga app na in-install mula sa website. Hiwalay ang hero mo sa app sa hero mo sa browser; gamitin ang <em>Ipadala ang hero</em> sa Settings para ilipat ito.',
      com_h: 'Komunidad', com_lead: 'Magbahagi ng mga ideya para sa laro, mag-ulat ng mga bug, maghanap ng makakasama sa co-op at ipakita ang pinakamagaganda mong card. May forum ang Discord para sa bawat isa.',
      f_version: 'bersyon', f_guide: 'Paano Maglaro', f_cards: 'Listahan ng card',
      f_legal: 'Isang hindi opisyal at libreng fan game na ginawa para sa kasiyahan. Hindi kaanib o inendorso ng Gamevil o ng Com2uS. Ang Zenonia at ang orihinal nitong art at musika ay pag-aari ng kanilang mga may-ari.',
      pick: 'Piliin ang iyong wika', pick_note: 'Mapapalitan mo ito anumang oras gamit ang 🌐 na button sa itaas.'
    },
    ja: {
      nav_play: 'プレイ', nav_guide: '遊び方', nav_cards: 'カード', nav_android: 'Android', nav_community: 'コミュニティ', lang_btn: '言語',
      srv: 'サーバー', srv_title: 'オンライン協力プレイ、マーケット、ヒーローコードはこのサーバーで動いています', srv_on: 'サーバー稼働中', srv_wake: 'サーバー起動中…', srv_down: 'サーバー停止中',
      tag: 'モンスターを狩り、<b>カードを奪い</b>、そのカードで戦おう。そして家に帰って、ランタンの下で眠ろう。',
      play: '今すぐプレイ · ダウンロード不要', played: '{n}人がプレイ', downloaded: '{n}件のダウンロード', playing: '{n}人がプレイ中',
      b_free: '✓ 無料', b_noads: '✓ 広告なし', b_nomoney: '✓ 課金は一切なし', apk: 'Androidアプリを入手', discord: 'Discordに参加',
      works: 'PC・タブレット・スマホで遊べます（スマホは横向きで）· ヒーローはあなたの端末に保存されます', reel_cap: 'ゲーム画面より',
      feat_h: 'できること', feat_lead: 'モンスターを狩ってカードを集め、自分の戦い方に合ったデッキを組み、自分のペースで名もなき者から伝説へ。',
      c1h: '集めて、組む', c1p: 'どのモンスターもカードを落とします。デッキを組み、カードを合成し、コンボを見つけ、戦い方を変えるスキルを育てよう。',
      c2h: '友だちと協力プレイ', c2p: '1つの世界に最大4人のヒーロー。人数が多いほどモンスターも強くなります。4文字のコードで参加。',
      c3h: 'ブラックホールとレイド', c3p: '野原に裂け目が開きます。中に入ってボスと戦い、レイドに挑み、塔を登り、アリーナで腕試し。',
      c4h: '召喚', c4p: 'プレイで稼いだコインでクリスタルマシンを回して、レアカードを手に入れよう。課金は一切なし。',
      c5h: '気と気弾', c5p: '気を覚えたら、長押しで4段階のチャージを重ねて巨大な球を作り、投げつけよう。すべての攻撃がクリティカルに。',
      c6h: 'ドライブに出かけよう', c6p: '農場掲示板で車を解放して、歩きの2倍以上の速さで荒野を走ろう。カーブでドリフト、クラクションを鳴らして、好きな場所に駐車。',
      c7h: '帰る場所', c7p: '作物を育て、動物を飼い、料理をして、部屋を飾ろう。一日を穏やかに終えられる場所。',
      c8h: 'のんびりした時間', c8p: '釣り、たき火、日記、フォトアルバム。のんびりモードなら、くつろぎたいときに何もかも穏やかに。',
      learn_h: 'はじめての方へ', learn_lead: 'ガイドでは、操作、戦闘、デッキ、農場、オンライン協力プレイをゲームの画像つきで紹介しています。カードリストでは、すべてのカードとその魔法・パッシブを確認できます。',
      guide_btn: '遊び方', cards_btn: 'カードリスト', trailer_h: 'トレーラー',
      and_h: 'スマホで遊ぶ', and_lead: 'インストール不要で、スマホのブラウザからそのまま遊べます（ブラウザのメニューで「ホーム画面に追加」を選ぶとアプリのように使えます）。Androidアプリもあります。',
      step1: 'Androidスマホで、上の<strong>Androidアプリを入手</strong>をタップしてダウンロードします。',
      step2: 'ダウンロードしたファイルを開きます。ブラウザからのインストールを許可するか聞かれるので、今回だけ許可してください。',
      step3: '<strong>インストール</strong>をタップして、Zenonia Card Huntersを開きます。横向き・全画面で遊べます。',
      and_note: 'このアプリはPlayストアにないため、Androidが警告を表示します。Webサイトから入れるアプリではよくあることです。アプリのヒーローはブラウザのヒーローとは別なので、設定の<em>ヒーローを送る</em>で移せます。',
      com_h: 'コミュニティ', com_lead: 'ゲームのアイデアを出したり、バグを報告したり、協力プレイの仲間を探したり、自慢のカードを見せ合ったり。Discordにはそれぞれのフォーラムがあります。',
      f_version: 'バージョン', f_guide: '遊び方', f_cards: 'カードリスト',
      f_legal: '楽しみのために作られた、非公式の無料ファンゲームです。GamevilおよびCom2uSとは関係がなく、承認も受けていません。Zenonia とそのオリジナルのアートと音楽は、それぞれの権利者に帰属します。',
      pick: '言語を選んでください', pick_note: '上の🌐ボタンでいつでも変更できます。'
    },
    vi: {
      nav_play: 'Chơi', nav_guide: 'Cách chơi', nav_cards: 'Thẻ bài', nav_android: 'Android', nav_community: 'Cộng đồng', lang_btn: 'Ngôn ngữ',
      srv: 'Máy chủ', srv_title: 'Chơi co-op trực tuyến, chợ và mã anh hùng chạy trên máy chủ này', srv_on: 'Máy chủ đang chạy', srv_wake: 'Máy chủ đang khởi động…', srv_down: 'Máy chủ ngừng hoạt động',
      tag: 'Săn quái vật. <b>Cướp thẻ bài của chúng.</b> Chiến đấu bằng chính những thẻ đó. Rồi về nhà và ngủ dưới những chiếc đèn lồng.',
      play: 'Chơi ngay · không cần tải', played: '{n} người đã chơi', downloaded: '{n} lượt tải', playing: '{n} người đang chơi',
      b_free: '✓ Miễn phí', b_noads: '✓ Không quảng cáo', b_nomoney: '✓ Không bao giờ dùng tiền thật', apk: 'Tải ứng dụng Android', discord: 'Tham gia Discord',
      works: 'Chơi được trên PC, máy tính bảng và điện thoại (xoay ngang điện thoại) · Anh hùng của bạn được lưu trên thiết bị của bạn', reel_cap: 'trực tiếp từ trò chơi',
      feat_h: 'Bạn có thể làm gì', feat_lead: 'Săn quái vật để lấy thẻ bài, xây bộ bài hợp với lối đánh của bạn, và từ vô danh trở thành huyền thoại theo nhịp của riêng bạn.',
      c1h: 'Sưu tầm và xây dựng', c1p: 'Quái vật nào cũng rơi thẻ bài. Xây bộ bài, hợp nhất thẻ, tìm combo và nâng cấp kỹ năng thay đổi cách bạn chiến đấu.',
      c2h: 'Co-op cùng bạn bè', c2p: 'Tối đa bốn anh hùng trong một thế giới. Càng đông người chơi, quái vật càng mạnh. Tham gia bằng mã 4 chữ cái.',
      c3h: 'Hố Đen và đột kích', c3p: 'Những vết nứt mở ra giữa cánh đồng. Bước vào để đấu trùm, tham gia đột kích, leo tháp và thử sức ở đấu trường.',
      c4h: 'Triệu hồi', c4p: 'Quay máy pha lê để nhận thẻ hiếm bằng xu kiếm được khi chơi. Không bao giờ dùng tiền thật.',
      c5h: 'Ki và Bom Ki', c5p: 'Học Ki, rồi giữ để gom một quả cầu khổng lồ qua bốn mức nạp và ném nó đi. Mọi đòn đánh đều chí mạng.',
      c6h: 'Lên đường', c6p: 'Mở khóa xe hơi ở Bảng Nông Trại và chạy khắp Vùng Hoang Dã nhanh hơn gấp đôi đi bộ. Drift qua khúc cua, bóp còi, đỗ xe ở bất cứ đâu.',
      c7h: 'Một mái nhà để trở về', c7p: 'Trồng trọt, nuôi thú, nấu ăn và trang trí. Một nơi yên bình để khép lại buổi tối.',
      c8h: 'Những phút thư thả', c8p: 'Câu cá, lửa trại, nhật ký và album ảnh. Chế độ ấm cúng giữ mọi thứ nhẹ nhàng khi bạn muốn thư giãn.',
      learn_h: 'Bạn mới đến?', learn_lead: 'Hướng dẫn chỉ bạn cách điều khiển, chiến đấu, bộ bài, nông trại và co-op trực tuyến, kèm hình ảnh trong trò chơi. Danh sách thẻ cho thấy mọi thẻ, phép và nội tại của nó.',
      guide_btn: 'Cách chơi', cards_btn: 'Danh sách thẻ', trailer_h: 'Trailer',
      and_h: 'Chơi trên điện thoại', and_lead: 'Chơi ngay trong trình duyệt điện thoại mà không cần cài đặt (chọn "Thêm vào màn hình chính" trong menu trình duyệt để dùng như một ứng dụng), hoặc tải ứng dụng Android.',
      step1: 'Trên điện thoại Android, chạm vào <strong>Tải ứng dụng Android</strong> ở trên để tải về.',
      step2: 'Mở tệp đã tải. Android sẽ hỏi có cho phép cài đặt từ trình duyệt không: hãy cho phép lần này.',
      step3: 'Chạm <strong>Cài đặt</strong>, rồi mở Zenonia Card Hunters. Trò chơi chạy ngang, toàn màn hình.',
      and_note: 'Ứng dụng không có trên Play Store nên Android sẽ hiện cảnh báo: điều này bình thường với ứng dụng cài từ trang web. Anh hùng trong ứng dụng tách riêng với anh hùng trên trình duyệt; dùng <em>Gửi anh hùng</em> trong Cài đặt để chuyển sang.',
      com_h: 'Cộng đồng', com_lead: 'Chia sẻ ý tưởng cho trò chơi, báo lỗi, tìm bạn chơi co-op và khoe những thẻ bài đẹp nhất. Discord có diễn đàn riêng cho từng việc.',
      f_version: 'phiên bản', f_guide: 'Cách chơi', f_cards: 'Danh sách thẻ',
      f_legal: 'Một trò chơi do người hâm mộ làm, không chính thức và miễn phí, làm cho vui. Không liên kết với và không được Gamevil hay Com2uS bảo trợ. Zenonia cùng hình ảnh và âm nhạc gốc thuộc về chủ sở hữu của chúng.',
      pick: 'Chọn ngôn ngữ của bạn', pick_note: 'Bạn có thể đổi bất cứ lúc nào bằng nút 🌐 ở trên cùng.'
    }
  };
  var KEY = 'zch_site_lang', cur = 'en';
  var has = function (c) { return !!T[c]; };
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  // the device's languages, best first: the first one the page has (fil also answers to tl, Tagalog)
  function device() {
    var list = []; try { list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']; } catch (e) {}
    for (var i = 0; i < list.length; i++) { var b = String(list[i]).toLowerCase(), c = b.split('-')[0]; if (c === 'tl') c = 'fil'; if (has(c)) return c; }
    return 'en';
  }
  // already chosen? here first, else in the game (a player who chose a language in play/ is not asked again here)
  function saved() {
    var s = get(KEY); if (s && has(s)) return s;
    try { var g = JSON.parse(get('zch_settings') || '{}'); if (g.langPicked && g.lang && has(g.lang)) return g.lang; } catch (e) {}
    return null;
  }
  // remember it here and tell the game too (merged into its settings, nothing else changed)
  function remember(c) {
    put(KEY, c);
    var g = {}; try { g = JSON.parse(get('zch_settings') || '{}') || {}; } catch (e) { g = {}; }
    g.lang = c; g.langPicked = 1; put('zch_settings', JSON.stringify(g));
  }
  function t(k) { var d = T[cur] || T.en; return d[k] != null ? d[k] : T.en[k]; }
  function apply(c) {
    cur = has(c) ? c : 'en';
    document.documentElement.lang = cur;
    document.documentElement.setAttribute('data-lang', cur);
    document.querySelectorAll('[data-t]').forEach(function (el) { var v = t(el.getAttribute('data-t')); if (v != null) el.innerHTML = v; });
    document.querySelectorAll('[data-t-title]').forEach(function (el) { var v = t(el.getAttribute('data-t-title')); if (v != null) el.title = v; });
    var b = document.getElementById('langBtn'); if (b) { b.lastChild.textContent = LANGS.filter(function (L) { return L[0] === cur; })[0][1]; b.title = t('lang_btn'); b.setAttribute('aria-label', t('lang_btn')); }
    document.dispatchEvent(new Event('sitelang'));
  }
  // the card that asks: every language in its own name (and its English name), the device's own lit first
  function ask(first) {
    var old = document.getElementById('langPick'); if (old) old.remove();
    var want = first ? device() : cur, pickIn = first ? want : cur;
    var box = document.createElement('div'); box.id = 'langPick'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    var html = '<div class="lp-card"><h2>' + T[pickIn].pick + '</h2>' + (pickIn !== 'en' ? '<p class="lp-en">Choose your language</p>' : '') + '<div class="lp-list">';
    LANGS.forEach(function (L) {
      html += '<button type="button" data-code="' + L[0] + '" lang="' + L[0] + '"' + (L[0] === want ? ' class="on"' : '') + '><span>' + L[1] + '</span>' + (L[2] ? '<small>' + L[2] + '</small>' : '') + '</button>';
    });
    html += '</div><p class="lp-note">' + T[pickIn].pick_note + '</p></div>';
    box.innerHTML = html; document.body.appendChild(box);
    if (!first) box.addEventListener('click', function (e) { if (e.target === box) close(); });
    function close() { box.remove(); document.removeEventListener('keydown', key); }
    function key(e) { if (e.key === 'Escape' && !first) close(); }
    document.addEventListener('keydown', key);
    box.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () { var c = b.getAttribute('data-code'); remember(c); apply(c); close(); });
    });
    var on = box.querySelector('button.on'); if (on) on.focus();
  }
  window.siteLang = { t: t, cur: function () { return cur; }, ask: ask };
  var s = saved();
  apply(s || device());
  if (!s) ask(true);
  var b = document.getElementById('langBtn'); if (b) b.addEventListener('click', function () { ask(false); });
})();
