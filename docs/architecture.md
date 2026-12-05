# Architecture de RecoIA

## 1. Vue d'ensemble

```mermaid
flowchart LR
    U[Navigateur Angular :4200] -->|REST + JWT| GW[api-gateway :8080]
    GW --> AUTH[auth-service :8081]
    GW --> STU[student-service :8082]
    GW --> BOOK[book-service :8083]
    GW --> INT[interaction-service :8084]
    GW --> REC[recommendation-service :8085]
    GW --> NOT[notification-service :8086]
    REC -->|gRPC :9082| STU
    REC -->|gRPC :9084| INT
    REC -->|REST interne| BOOK
    REC -->|REST| AI[ai-service Python :8090]
    REC -->|REST interne| NOT
    CFG[config-service :8888] -.configuration.-> GW
    AUTH --- DB1[(recoia_auth)]
    STU --- DB2[(recoia_student)]
    BOOK --- DB3[(recoia_book)]
    INT --- DB4[(recoia_interaction)]
    REC --- DB5[(recoia_reco)]
    NOT --- DB6[(recoia_notification)]
```

| Service | Port | Rôle | Protocoles |
|---|---|---|---|
| api-gateway | 8080 | Point d'entrée unique : validation du JWT, règles par rôle, CORS, en-têtes de sécurité, limitation des connexions | REST |
| auth-service | 8081 | Inscription, connexion, émission du JWT | REST |
| student-service | 8082 (gRPC 9082) | Profils et centres d'intérêt | REST, gRPC serveur |
| book-service | 8083 | Catalogue, recherche, import CSV | REST |
| interaction-service | 8084 (gRPC 9084) | Notes, favoris, consultations | REST, gRPC serveur |
| recommendation-service | 8085 | Orchestration des recommandations, feedback, tableau de bord | REST, GraphQL, gRPC client |
| notification-service | 8086 | Notifications utilisateur | REST |
| config-service | 8888 | Configuration commune (dépôt natif) | HTTP |
| ai-service | 8090 | Moteur de recommandation hybride | REST |

## 2. Règle de propriété des données

Chaque service n'accède **qu'à sa propre base**. Les identifiants d'un autre service (`user_id`, `book_id`) sont de simples
nombres, **sans clé étrangère inter-bases** : la cohérence est assurée par les appels entre services. Les clés étrangères
n'existent qu'à l'intérieur d'un schéma (`student_interests → student_profiles`, `book_genres → books`).
Exception de jointure : `books.external_id` conserve l'identifiant Goodreads utilisé par ai-service.

## 3. Cas d'utilisation

```mermaid
flowchart LR
    S((Étudiant))
    A((Administrateur))
    S --> U1[S'inscrire / se connecter]
    S --> U2[Gérer son profil et ses intérêts]
    S --> U3[Parcourir et rechercher le catalogue]
    S --> U4[Noter, mettre en favori, consulter]
    S --> U5[Générer des recommandations]
    S --> U6[Accepter ou rejeter une suggestion]
    A --> U1
    A --> V1[Gérer les livres]
    A --> V2[Importer un CSV]
    A --> V3[Consulter les étudiants]
    A --> V4[Analyser les interactions]
    A --> V5[Voir les statistiques de recommandation]
```

## 4. Diagramme de classes (entités persistées)

```mermaid
classDiagram
    class User { Long id; String email; String passwordHash; Role role; boolean demo; Instant createdAt }
    class StudentProfile { Long id; Long userId; String fullName; String university; String fieldOfStudy; String level; Set~String~ interests }
    class Book { Long id; Long externalId; String title; String authors; String isbn; String description; String imageUrl; Integer publicationYear; Double averageRating; Integer ratingsCount; Set~String~ genres }
    class Rating { Long id; Long userId; Long bookId; int stars }
    class Favorite { Long id; Long userId; Long bookId }
    class Consultation { Long id; Long userId; Long bookId; Instant viewedAt }
    class Recommendation { Long id; Long userId; Long bookId; double score; String reason; Status status }
    class Notification { Long id; Long userId; String type; String message; boolean read }
    User "1" .. "0..1" StudentProfile : userId
    User "1" .. "*" Rating : userId
    Book "1" .. "*" Rating : bookId
    User "1" .. "*" Favorite : userId
    User "1" .. "*" Consultation : userId
    User "1" .. "*" Recommendation : userId
    Book "1" .. "*" Recommendation : bookId
    User "1" .. "*" Notification : userId
```

Les liens en pointillés sont des **références par identifiant** entre services, pas des clés étrangères.

## 5. Séquence « demande de recommandation »

```mermaid
sequenceDiagram
    actor E as Étudiant
    participant FE as Angular
    participant GW as Gateway
    participant RS as Recommendation
    participant ST as Student (gRPC)
    participant IN as Interaction (gRPC)
    participant BK as Book
    participant AI as ai-service
    participant NT as Notification
    E->>FE: Clic « Générer »
    FE->>GW: POST /api/recommendations/generate (JWT)
    GW->>GW: Valide le JWT, ajoute X-User-Id
    GW->>RS: POST /api/recommendations/generate
    RS->>ST: GetProfile(user_id)
    ST-->>RS: intérêts
    RS->>IN: GetUserInteractions(user_id)
    IN-->>RS: notes, favoris, consultations
    RS->>BK: lookup (ids internes vers ids Goodreads)
    BK-->>RS: correspondances
    RS->>AI: POST /recommend
    AI-->>RS: livres, scores, composantes, raisons
    RS->>BK: lookup (ids Goodreads vers ids internes)
    BK-->>RS: correspondances
    RS->>RS: Remplace les suggestions PENDING et persiste
    RS->>NT: notification interne
    RS-->>GW: liste des recommandations
    GW-->>FE: 200
    FE-->>E: Cartes de recommandation
```

## 6. Modèle de données par service

```mermaid
erDiagram
    USERS { bigint id PK
            varchar email UK
            varchar password_hash
            varchar role
            bit is_demo }
    STUDENT_PROFILES ||--o{ STUDENT_INTERESTS : possede
    STUDENT_PROFILES { bigint id PK
                       bigint user_id UK
                       varchar full_name }
    STUDENT_INTERESTS { bigint profile_id PK
                        varchar interest PK }
    BOOKS ||--o{ BOOK_GENRES : classe
    BOOKS { bigint id PK
            bigint external_id UK
            varchar title
            varchar isbn UK }
    BOOK_GENRES { bigint book_id PK
                  varchar genre PK }
    RATINGS { bigint id PK
              bigint user_id
              bigint book_id
              int stars }
    FAVORITES { bigint id PK
                bigint user_id
                bigint book_id }
    CONSULTATIONS { bigint id PK
                    bigint user_id
                    bigint book_id }
    RECOMMENDATIONS { bigint id PK
                      bigint user_id
                      bigint book_id
                      double score
                      varchar status }
    NOTIFICATIONS { bigint id PK
                    bigint user_id
                    varchar type }
```

Un schéma par service : `recoia_auth` (USERS), `recoia_student`, `recoia_book`, `recoia_interaction` (RATINGS, FAVORITES,
CONSULTATIONS), `recoia_reco`, `recoia_notification`. Contraintes : note 1 à 5 (CHECK), une note et un favori par couple
`(user_id, book_id)` (UNIQUE), statuts et rôles bornés par CHECK.

## 7. Sécurité

- Le JWT (HS256, secret en variable d'environnement, ≥ 32 caractères) est validé **uniquement par la gateway**. Elle supprime
  toute valeur `X-User-Id` / `X-User-Role` fournie par le client puis réécrit ces en-têtes depuis le jeton.
- `/api/admin/**` exige le rôle ADMIN (403 sinon) ; jeton absent, expiré ou altéré : 401.
- Les services métier font confiance à ces en-têtes : **ils ne doivent jamais être exposés directement** (réseau privé ou
  pare-feu). Les endpoints `/internal/**` ne sont pas routés par la gateway et exigent `X-Internal-Token`.
- `POST /api/auth/login` : 10 tentatives par minute et par IP (429 au-delà). En-têtes de sécurité via `SecureHeaders`.
- Import CSV : extension `.csv`, taille ≤ 5 Mo, UTF-8 strict, colonnes obligatoires, doublons rejetés avec motif.
