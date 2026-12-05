# Méthode de recommandation (ai-service)

## Ce qui est réellement utilisé
Un moteur **hybride** calculé à la demande, sans entraînement au démarrage hormis le TF-IDF :

```
score(livre) = ( 0,45 × contenu + 0,35 × embedding + 0,20 × popularité ) / (somme des poids disponibles)  −  pénalité
```

1. **Contenu (TF-IDF)** : texte = titre + auteurs + genres + description, vectorisé par scikit-learn (unigrammes et bigrammes,
   matrice creuse, jamais de matrice N×N). Le profil est la moyenne pondérée des livres aimés ; la similarité est un cosinus.
   Les centres d'intérêt ajoutent un vecteur et un recouvrement de genres (25 % de la composante).
2. **Embeddings Kitabe** (300 dimensions, appris sur les notes de lecteurs réels de Goodbooks-10k) : cosinus entre le livre
   et la moyenne pondérée des livres aimés.
3. **Popularité** : note pondérée type IMDb `v/(v+m)·R + m/(v+m)·C`, ramenée dans [0, 1].
4. **Pénalité** : les livres rejetés ou notés 1–2 pèsent négativement (jusqu'à 0,25) sur leurs voisins.

Chaque composante est divisée par son maximum parmi les candidats, pour que les poids aient un sens malgré des échelles de
cosinus différentes. Une composante sans données est retirée et les poids restants sont renormalisés.

## Exemple chiffré (valeurs mesurées sur les données réelles)
Étudiant ayant seulement noté 5 *The Hunger Games*. Poids : 0,45 / 0,35 / 0,20.

| Livre | Contenu | Embedding | Popularité | Calcul | Score |
|---|---|---|---|---|---|
| *Catching Fire* (2e) | 0,676 | 1,000 | 0,743 | 0,45×0,676 + 0,35×1,000 + 0,20×0,743 | **0,803** |
| *The Return of the King* (47e) | 0,111 | 0,000 | 0,877 | 0,45×0,111 + 0,35×0,000 + 0,20×0,877 | **0,225** |

Le second livre est très populaire (0,877, plus que *Catching Fire*) mais sans lien avec l'historique : sa popularité ne
rapporte que 0,175 point, alors que la proximité contenu et embedding de *Catching Fire* en rapporte 0,654.
L'historique domine ; la popularité ne fait que départager. Chaque composante est d'abord divisée par son maximum parmi les
candidats, d'où les 1,000 : *Catching Fire* est le plus proche en embedding, un autre livre est le plus proche en contenu.

## Poids du profil
| Signal | Poids |
|---|---|
| Note 5 / note 4 | 2 / 1 |
| Favori | 1,5 |
| Recommandation acceptée | 1 |
| Note 1 ou 2, recommandation rejetée | négatif (2 et 1 / 1,5) |
| Consulté sans note | exclu des résultats, sans influence sur le profil |

## Cas particuliers
- **Cold start** (ni historique ni intérêt) : classement par popularité seule.
- **Intérêts seuls** : contenu (recouvrement de genres + TF-IDF) et popularité.
- **Livres importés** : pas d'embedding ; classés sur contenu et popularité, sans malus injuste.
- **Déterminisme** : mêmes entrées, mêmes sorties (tri par score puis `book_id`, scores arrondis à 6 décimales).

## Limites
- Le catalogue ajouté par l'admin n'a pas d'embedding et vit en mémoire dans ai-service (à renvoyer après redémarrage).
- Les embeddings viennent d'un jeu de lecteurs externe : aucun étudiant de RecoIA n'y figure.
- Aucune explication causale : la « raison » affichée est le livre aimé le plus proche, ou les genres correspondants.

## Évaluation (données synthétiques uniquement)
`ai-service/scripts/evaluate_leave_one_out.py` (200 étudiants fabriqués, graine 42) et `evaluate_demo_students.py`
(30 étudiants de démo). Résultats observés : Hit@50 de 2 à 3,5 % selon la configuration (hasard ≈ 0,5 %), sans écart
significatif entre hybride, contenu, embeddings et popularité. **Ces chiffres ne valident pas la qualité réelle** : les notes
sont générées à partir des genres et tirées selon la popularité, ce qui avantage mécaniquement certaines composantes.
À présenter comme test de non-régression, pas comme preuve scientifique.
