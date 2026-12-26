import os, getpass
from dotenv import load_dotenv
import mysql.connector
from werkzeug.security import generate_password_hash
load_dotenv()
conn=mysql.connector.connect(host=os.getenv('DB_HOST','127.0.0.1'),port=int(os.getenv('DB_PORT','3306')),user=os.getenv('DB_USER','root'),password=os.getenv('DB_PASSWORD',''),database=os.getenv('DB_NAME','booknest_db'))
name=input('Admin name: ').strip(); email=input('Admin email: ').strip().lower(); password=getpass.getpass('Admin password (8+ chars): ')
if len(password)<8: raise SystemExit('Password must be at least 8 characters')
cur=conn.cursor(); cur.execute("INSERT INTO users(name,email,password_hash,role,status) VALUES(%s,%s,%s,'Administrator','active')",(name,email,generate_password_hash(password))); conn.commit(); print('Admin account created.'); cur.close(); conn.close()
