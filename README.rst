Deezer Enhanced v3
==================

Deezer pour Windows, avec une interface en verre et des thèmes complets.

**Installer**

1. `Télécharger l'installateur <https://github.com/Azib1/deezer-enhanced/releases/latest/download/Deezer-Enhanced-Setup.exe>`_
2. L'ouvrir, puis suivre les étapes. Rien d'autre à installer.
3. Se connecter à son compte Deezer.

Windows peut afficher « Windows a protégé votre ordinateur », car l'installateur
n'est pas signé. Cliquer sur « Informations complémentaires », puis « Exécuter
quand même ».

Ce qu'il y a dedans
-------------------

- Quatre thèmes complets : Verre neutre, Verre teinté, Vice City, Forêt de minuit
- Des thèmes simples, et l'apparence d'origine de Deezer
- Un écran Flow en grand, avec des gestes à la souris ou au pavé tactile
- Le choix du menu et du fond, y compris avec sa propre image
- Une icône près de l'horloge et des raccourcis clavier globaux
- En option : affichage sur Discord, notifications, blocage des publicités, Deemix

Les fonctions réservées à Deezer Premium le restent.

Compiler soi-même
-----------------

Il faut Node.js et Rust.

.. code-block:: sh

   cd web
   npm install
   cd ..
   npx @tauri-apps/cli@2 build

Crédits et licence
------------------

D'après `Deezer Enhanced <https://github.com/duzda/deezer-enhanced>`_ de duzda,
sous licence MIT. La v3 (coque en Rust, thèmes complets, réglages) est de Azib1,
sous licence MIT également. Les deux mentions sont dans le fichier LICENSE.

Images des thèmes créées avec une IA. Icône d'engrenage : Material Icons, Apache 2.0.

Projet non officiel, sans lien avec Deezer.
