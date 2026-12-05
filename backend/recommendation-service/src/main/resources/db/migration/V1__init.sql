CREATE TABLE recommendations (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    user_id    BIGINT       NOT NULL,
    book_id    BIGINT       NOT NULL,
    score      DOUBLE       NOT NULL,
    reason     VARCHAR(500),
    status     VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    created_at DATETIME(6),
    PRIMARY KEY (id),
    CONSTRAINT ck_reco_status CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX idx_reco_user ON recommendations (user_id);
