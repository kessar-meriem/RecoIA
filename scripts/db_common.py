import os
import pymysql

DATABASES = {  # module Maven -> schema
    "auth-service": "recoia_auth",
    "student-service": "recoia_student",
    "book-service": "recoia_book",
    "interaction-service": "recoia_interaction",
    "recommendation-service": "recoia_reco",
    "notification-service": "recoia_notification",
}


def connect(db=None):
    return pymysql.connect(host=os.environ.get("DB_HOST", "127.0.0.1"), port=int(os.environ.get("DB_PORT", 3306)),
                           user=os.environ.get("DB_USER", "root"), password=os.environ.get("DB_PASSWORD", ""),
                           database=db, charset="utf8mb4", autocommit=False)
