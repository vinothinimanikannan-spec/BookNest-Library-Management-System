import os
import getpass
import mysql.connector
from dotenv import load_dotenv
from werkzeug.security import generate_password_hash

load_dotenv()

conn = mysql.connector.connect(
    host=os.getenv('DB_HOST', '127.0.0.1'),
    port=int(os.getenv('DB_PORT', '3306')),
    user=os.getenv('DB_USER', 'root'),
    password=os.getenv('DB_PASSWORD', ''),
    database=os.getenv('DB_NAME', 'booknest_db')
)

email = 'admin@gmail.com'
password = getpass.getpass('Enter new admin password: ')

if len(password) < 8:
    print('Password must be at least 8 characters')
else:
    cur = conn.cursor()
    cur.execute(
        "UPDATE users SET password_hash=%s WHERE email=%s AND role='Administrator'",
        (generate_password_hash(password), email)
    )
    conn.commit()

    if cur.rowcount:
        print('Admin password updated successfully!')
    else:
        print('Admin account not found!')

    cur.close()

conn.close()