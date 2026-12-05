CREATE TABLE books (
    id               BIGINT       NOT NULL AUTO_INCREMENT,
    external_id      BIGINT,                         -- identifiant Goodreads, cle utilisee par ai-service
    title            VARCHAR(300) NOT NULL,
    authors          VARCHAR(500) NOT NULL,
    isbn             VARCHAR(20),
    description      TEXT,
    image_url        VARCHAR(500),
    publication_year INT,
    average_rating   DOUBLE,
    ratings_count    INT,
    PRIMARY KEY (id),
    CONSTRAINT uk_books_isbn UNIQUE (isbn),
    CONSTRAINT uk_books_external UNIQUE (external_id),
    CONSTRAINT ck_books_rating CHECK (average_rating IS NULL OR (average_rating >= 0 AND average_rating <= 5))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX idx_books_title ON books (title);

CREATE TABLE book_genres (
    book_id BIGINT      NOT NULL,
    genre   VARCHAR(60) NOT NULL,
    PRIMARY KEY (book_id, genre),
    CONSTRAINT fk_genre_book FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX idx_genre_name ON book_genres (genre);
