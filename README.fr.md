<img src="assets/logo.svg" alt="" width="96">

# fivem-optimize

*[English version](README.md)*

**[Site web](https://senderidentifier.github.io/fivem-optimize/)**

Un skill Claude Code qui rend une ressource FiveM moins gourmande sans changer ce qu'elle fait. Il marche avec ESX, QBCore, Qbox, ox_core, en standalone et avec un framework maison : il lit d'abord ton projet et réutilise ce qui existe.

Il cherche les boucles en `Wait(0)` inutiles, les calculs de distance lents, les événements envoyés en boucle, les requêtes SQL répétées et le NUI mis à jour à chaque image. Il ne touche pas aux natives qui doivent tourner à chaque image, comme `DrawMarker`, et n'annonce aucun gain sans chiffres `resmon`.

## Installation

Dans Claude Code :

```
/plugin marketplace add senderidentifier/fivem-optimize
/plugin install fivem-optimize@fivem-optimize
```

Ou copie `skills/fivem-optimize` dans `~/.claude/skills/`.

## Utilisation

Ouvre le dossier de tes ressources et demande : « optimise cette ressource ». Fais un commit ou une copie avant, car il modifie les fichiers. Avec un framework maison, garde sa ressource « core » dans le dossier pour qu'il puisse la lire.

## État

Version initiale. Sur un essai avec une petite ressource inventée (1 exécution chacun), les résultats avec et sans le skill étaient presque identiques, et rien n'a été lancé en jeu. Les retours sur de vraies ressources, avec le `resmon` avant et après, sont les bienvenus.

## Licence

[MIT](LICENSE)
