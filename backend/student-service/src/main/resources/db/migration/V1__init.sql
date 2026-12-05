CREATE TABLE student_profiles (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    user_id        BIGINT       NOT NULL,           -- id du auth-service (pas de FK inter-bases)
    full_name      VARCHAR(120) NOT NULL,
    university     VARCHAR(255),
    field_of_study VARCHAR(255),
    level          VARCHAR(255),
    is_demo        BIT(1)       NOT NULL DEFAULT b'0',
    updated_at     DATETIME(6),
    PRIMARY KEY (id),
    CONSTRAINT uk_student_user UNIQUE (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE student_interests (
    profile_id BIGINT      NOT NULL,
    interest   VARCHAR(60) NOT NULL,
    PRIMARY KEY (profile_id, interest),
    CONSTRAINT fk_interest_profile FOREIGN KEY (profile_id) REFERENCES student_profiles (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX idx_interest_name ON student_interests (interest);
