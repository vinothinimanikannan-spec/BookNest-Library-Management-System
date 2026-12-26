import os
import json
import secrets
import smtplib
import uuid
from datetime import datetime, timedelta, date
from email.message import EmailMessage
from functools import wraps

from flask import Flask, request, jsonify, g, send_from_directory
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired

import mysql.connector
from mysql.connector import pooling
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env", override=True)

app = Flask(__name__)

app.config['SECRET_KEY'] = os.getenv(
    'FLASK_SECRET_KEY',
    'dev-only-change-this-secret'
)
serializer = URLSafeTimedSerializer(
    app.config['SECRET_KEY']
)

# =====================================================
# CORS CONFIGURATION
# =====================================================

# CORS(
#     app,
#     resources={
#         r'/api/*': {
#             'origins': [
#                 'http://localhost:5173',
#                 'http://127.0.0.1:5173',
#                 'http://localhost:5174',
#                 'http://127.0.0.1:5174',
#             ]
#         }
#     },
#     allow_headers=['Content-Type', 'Authorization'],
#     methods=['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
# )

# serializer = URLSafeTimedSerializer(app.config['SECRET_KEY'])
CORS(
    app,
    resources={r'/api/*': {'origins': '*'}},
    allow_headers=['Content-Type', 'Authorization'],
    methods=['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
)

# =====================================================
# BOOK IMAGE UPLOAD CONFIGURATION
# =====================================================

UPLOAD_FOLDER = os.path.join(
    BASE_DIR,
    'uploads'
)

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 5 * 1024 * 1024

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp'}


def allowed_image(filename):
    return (
        '.' in filename
        and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS
    )


@app.get('/uploads/<path:filename>')
def uploaded_image(filename):
    return send_from_directory(
        app.config['UPLOAD_FOLDER'],
        filename
    )


def save_book_image(file):
    if not file or not file.filename:
        return None

    safe_name = secure_filename(file.filename)
    if not safe_name or not allowed_image(safe_name):
        raise ValueError('Only PNG, JPG, JPEG and WEBP images are allowed.')

    extension = safe_name.rsplit('.', 1)[1].lower()
    filename = f'{uuid.uuid4().hex}.{extension}'

    file.save(os.path.join(app.config['UPLOAD_FOLDER'], filename))
    return f'/uploads/{filename}'


def delete_book_image(image_url):
    if not image_url:
        return

    filename = os.path.basename(image_url.replace('\\', '/'))
    if not filename:
        return

    upload_root = os.path.abspath(app.config['UPLOAD_FOLDER'])
    filepath = os.path.abspath(os.path.join(upload_root, filename))

    if os.path.commonpath([upload_root, filepath]) != upload_root:
        return

    if os.path.isfile(filepath):
        os.remove(filepath)


# =====================================================
# DATABASE CONNECTION
# =====================================================

pool = pooling.MySQLConnectionPool(
    pool_name='booknest_pool',
    pool_size=8,
    host=os.getenv('DB_HOST', '127.0.0.1'),
    port=int(os.getenv('DB_PORT', '3306')),
    user=os.getenv('DB_USER', 'root'),
    password=os.getenv('DB_PASSWORD', ''),
    database=os.getenv('DB_NAME', 'booknest_db')
)


def db_run(sql, params=(), fetch=False, one=False, commit=False):
    conn = pool.get_connection()
    cur = conn.cursor(dictionary=True)

    try:
        cur.execute(sql, params)

        result = (
            cur.fetchone()
            if one
            else cur.fetchall()
            if fetch
            else cur.lastrowid
        )

        if commit:
            conn.commit()

        return result

    finally:
        cur.close()
        conn.close()


# =====================================================
# ACTIVITY LOG
# =====================================================

def log(action, entity_type, entity_id=None,
        details=None, target_user_id=None):
    actor = getattr(g, 'user', None)

    db_run(
        '''
        INSERT INTO activity_logs
        (actor_user_id, target_user_id, action,
         entity_type, entity_id, details, ip_address)
        VALUES (%s,%s,%s,%s,%s,%s,%s)
        ''',
        (
            actor['id'] if actor else None,
            target_user_id,
            action,
            entity_type,
            entity_id,
            json.dumps(details or {}, ensure_ascii=False, default=str),
            request.headers.get('X-Forwarded-For', request.remote_addr)
        ),
        commit=True
    )


# =====================================================
# AUTHENTICATION
# =====================================================

def token_for(user):
    return serializer.dumps(
        {
            'id': user['id'],
            'role': user['role']
        },
        salt='booknest-auth'
    )


def auth(required_role=None):
    def deco(fn):
        @wraps(fn)
        def wrapped(*args, **kwargs):
            raw = request.headers.get('Authorization', '')

            if not raw.startswith('Bearer '):
                return jsonify(error='Authentication required'), 401

            try:
                payload = serializer.loads(
                    raw[7:],
                    salt='booknest-auth',
                    max_age=60 * 60 * 24 * 7
                )
            except (BadSignature, SignatureExpired):
                return jsonify(
                    error='Session expired. Please login again.'
                ), 401

            user = db_run(
                '''
                SELECT id,name,email,phone,location,role,status
                FROM users WHERE id=%s
                ''',
                (payload['id'],),
                one=True
            )

            if not user or user['status'] != 'active':
                return jsonify(
                    error='Account is blocked or unavailable'
                ), 403

            if required_role and user['role'] != required_role:
                return jsonify(
                    error='Admin permission required'
                ), 403

            g.user = user
            return fn(*args, **kwargs)

        return wrapped
    return deco


# =====================================================
# HEALTH CHECK
# =====================================================

@app.get('/api/health')
def health():
    db_run('SELECT 1', one=True)

    return jsonify(
        status='ok',
        service='BookNest API',
        database='connected'
    )


# =====================================================
# USER SIGNUP
# =====================================================

@app.post('/api/auth/signup')
def signup():
    d = request.get_json(silent=True) or {}

    name = (d.get('name') or '').strip()
    email = (d.get('email') or '').strip().lower()
    password = d.get('password') or ''

    if not name or '@' not in email or len(password) < 8:
        return jsonify(
            error='Enter valid name/email and password (minimum 8 characters).'
        ), 400

    if db_run('SELECT id FROM users WHERE email=%s', (email,), one=True):
        return jsonify(error='Email already registered'), 409

    try:
        uid = db_run(
            '''
            INSERT INTO users
            (name,email,phone,location,password_hash)
            VALUES (%s,%s,%s,%s,%s)
            ''',
            (
                name,
                email,
                (d.get('phone') or '').strip(),
                (d.get('location') or '').strip(),
                generate_password_hash(password)
            ),
            commit=True
        )
    except mysql.connector.IntegrityError:
        return jsonify(error='Email already registered'), 409

    log('user_registered', 'user', uid, {'email': email}, uid)

    user = db_run(
        '''
        SELECT id,name,email,phone,location,role,status
        FROM users WHERE id=%s
        ''',
        (uid,),
        one=True
    )

    return jsonify(
        id=uid,
        message='Account created successfully',
        token=token_for(user),
        user=user
    ), 201


# =====================================================
# USER / ADMIN LOGIN
# =====================================================

@app.post('/api/auth/login')
def login():
    d = request.get_json(silent=True) or {}

    email = (d.get('email') or '').strip().lower()
    password = d.get('password') or ''

    u = db_run(
        'SELECT * FROM users WHERE email=%s',
        (email,),
        one=True
    )

    if not u or not check_password_hash(u['password_hash'], password):
        return jsonify(error='Invalid email or password'), 401

    if u['status'] != 'active':
        log(
            'blocked_login_attempt',
            'user',
            u['id'],
            {'email': email},
            u['id']
        )
        return jsonify(
            error='Your account is blocked. Contact the administrator.'
        ), 403

    log(
        'user_login',
        'user',
        u['id'],
        {'role': u['role']},
        u['id']
    )

    safe = {
        k: u[k]
        for k in ('id', 'name', 'email', 'phone', 'location', 'role', 'status')
    }

    return jsonify(
        token=token_for(u),
        user=safe
    )


# =====================================================
# SEND PASSWORD RESET OTP
# =====================================================

@app.post('/api/auth/forgot-password')
def forgot_password():
    d = request.get_json(silent=True) or {}

    email = (d.get('email') or '').strip().lower()

    if not email or '@' not in email:
        return jsonify(error='Enter a valid email address.'), 400

    smtp_email = os.getenv('SMTP_EMAIL', '').strip()
    smtp_pass = os.getenv('SMTP_APP_PASSWORD', '').replace(' ', '').strip()
    print("DEBUG SMTP EMAIL:", repr(smtp_email))
    print("DEBUG SMTP PASSWORD EXISTS:", bool(smtp_pass))
    smtp_host = os.getenv('SMTP_HOST', 'smtp.gmail.com').strip()
    smtp_port = int(os.getenv('SMTP_PORT', '587'))
    minutes = int(os.getenv('OTP_EXPIRE_MINUTES', '5'))

    if (
        not smtp_email
        or not smtp_pass
        or 'yourgmail@gmail.com' in smtp_email.lower()
        or 'your-16-character-app-password' in smtp_pass.lower()
    ):
        return jsonify(
            error='Gmail SMTP is not configured. Check backend .env.'
        ), 503

    u = db_run(
        'SELECT id,email FROM users WHERE email=%s',
        (email,),
        one=True
    )

    if not u:
        return jsonify(
            message='If the account exists, an OTP has been sent.'
        ), 200

    otp = f'{secrets.randbelow(1000000):06d}'
    otp_hash = generate_password_hash(otp)
    expires_at = datetime.now() + timedelta(minutes=minutes)

    msg = EmailMessage()
    msg['Subject'] = 'BookNest Password Reset OTP'
    msg['From'] = smtp_email
    msg['To'] = email
    msg.set_content(
        f'''
Hello,

Your BookNest password reset OTP is:

{otp}

This OTP expires in {minutes} minutes.

Do not share this OTP with anyone.

If you did not request a password reset,
please ignore this email.

BookNest Team
'''
    )

    try:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=20) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(smtp_email, smtp_pass)
            server.send_message(msg)
    except Exception:
        app.logger.exception('BookNest SMTP sending failed')
        return jsonify(
            error='Could not send OTP. Check Gmail App Password settings.'
        ), 502

    db_run(
        '''
        UPDATE password_reset_otps
        SET used=1
        WHERE user_id=%s AND used=0
        ''',
        (u['id'],),
        commit=True
    )

    db_run(
        '''
        INSERT INTO password_reset_otps
        (user_id,otp_hash,expires_at)
        VALUES (%s,%s,%s)
        ''',
        (u['id'], otp_hash, expires_at),
        commit=True
    )

    return jsonify(
        message='OTP sent to your registered Gmail address.'
    )


# =====================================================
# VERIFY OTP AND RESET PASSWORD
# =====================================================

@app.post('/api/auth/reset-password')
def reset_password():
    d = request.get_json(silent=True) or {}

    email = (d.get('email') or '').strip().lower()
    otp = str(d.get('otp') or '').strip()
    password = d.get('password') or ''

    if len(password) < 8:
        return jsonify(
            error='Password must contain at least 8 characters.'
        ), 400

    if len(otp) != 6 or not otp.isdigit():
        return jsonify(error='Enter a valid 6-digit OTP.'), 400

    conn = pool.get_connection()
    cur = conn.cursor(dictionary=True)
    user_id = None

    try:
        conn.start_transaction()

        cur.execute('SELECT id FROM users WHERE email=%s', (email,))
        u = cur.fetchone()

        if not u:
            conn.rollback()
            return jsonify(error='Invalid or expired OTP'), 400

        user_id = u['id']

        cur.execute(
            '''
            SELECT *
            FROM password_reset_otps
            WHERE user_id=%s AND used=0
            ORDER BY id DESC
            LIMIT 1
            FOR UPDATE
            ''',
            (user_id,)
        )

        row = cur.fetchone()

        if not row:
            conn.rollback()
            return jsonify(error='Invalid or expired OTP'), 400

        expired = row['expires_at'] < datetime.now()
        attempts_exceeded = row['attempts'] >= 5
        valid_otp = check_password_hash(row['otp_hash'], otp)

        if expired or attempts_exceeded or not valid_otp:
            if not attempts_exceeded:
                cur.execute(
                    '''
                    UPDATE password_reset_otps
                    SET attempts=attempts+1
                    WHERE id=%s
                    ''',
                    (row['id'],)
                )

            conn.commit()
            return jsonify(error='Invalid or expired OTP'), 400

        new_hash = generate_password_hash(password)

        cur.execute(
            'UPDATE users SET password_hash=%s WHERE id=%s',
            (new_hash, user_id)
        )

        cur.execute(
            'UPDATE password_reset_otps SET used=1 WHERE id=%s',
            (row['id'],)
        )

        conn.commit()

    except Exception:
        conn.rollback()
        app.logger.exception('Password reset database error')
        return jsonify(
            error='Password reset failed. Please try again.'
        ), 500

    finally:
        cur.close()
        conn.close()

    log('password_reset', 'user', user_id, {}, user_id)

    return jsonify(message='Password updated. Please login.')


# =====================================================
# CHANGE PASSWORD - ADMIN & USER
# =====================================================

@app.post('/api/auth/change-password')
@auth()
def change_password():
    d = request.get_json(silent=True) or {}

    current_password = d.get('current_password') or ''
    new_password = d.get('new_password') or ''
    confirm_password = d.get('confirm_password') or ''

    if not current_password or not new_password or not confirm_password:
        return jsonify(error='All password fields are required.'), 400

    if len(new_password) < 8:
        return jsonify(
            error='Password must contain at least 8 characters.'
        ), 400

    if new_password != confirm_password:
        return jsonify(
            error='New password and confirm password do not match.'
        ), 400

    if current_password == new_password:
        return jsonify(error='New password must be different.'), 400

    user = db_run(
        'SELECT id, password_hash FROM users WHERE id=%s',
        (g.user['id'],),
        one=True
    )

    if not user:
        return jsonify(error='User not found.'), 404

    if not check_password_hash(user['password_hash'], current_password):
        return jsonify(error='Current password is incorrect.'), 401

    new_hash = generate_password_hash(new_password)

    db_run(
        'UPDATE users SET password_hash=%s WHERE id=%s',
        (new_hash, g.user['id']),
        commit=True
    )

    log(
        'password_changed',
        'user',
        g.user['id'],
        {'message': 'Password changed successfully'},
        g.user['id']
    )

    return jsonify(message='Password changed successfully.'), 200


# =====================================================
# MY PROFILE
# =====================================================

@app.get('/api/me')
@auth()
def me():
    return jsonify(user=g.user)


@app.put('/api/me')
@auth()
def update_me():
    d = request.get_json(silent=True) or {}

    name = (d.get('name') or '').strip()
    phone = (d.get('phone') or '').strip()
    location = (d.get('location') or '').strip()

    if not name:
        return jsonify(error='Name is required'), 400

    old = g.user.copy()

    db_run(
        '''
        UPDATE users
        SET name=%s,phone=%s,location=%s
        WHERE id=%s
        ''',
        (name, phone, location, g.user['id']),
        commit=True
    )

    log(
        'profile_updated',
        'user',
        g.user['id'],
        {
            'before': {
                'name': old['name'],
                'phone': old['phone'],
                'location': old['location']
            },
            'after': {
                'name': name,
                'phone': phone,
                'location': location
            }
        },
        g.user['id']
    )

    return jsonify(
        user=db_run(
            '''
            SELECT id,name,email,phone,location,role,status
            FROM users WHERE id=%s
            ''',
            (g.user['id'],),
            one=True
        )
    )


# =====================================================
# ADMIN USERS
# =====================================================

@app.get('/api/admin/users')
@auth('Administrator')
def admin_users():
    return jsonify(
        users=db_run(
            '''
            SELECT id,name,email,phone,location,role,status,created_at
            FROM users
            ORDER BY created_at DESC
            ''',
            fetch=True
        )
    )


@app.patch('/api/admin/users/<int:uid>/status')
@auth('Administrator')
def set_user_status(uid):
    status = (request.get_json(silent=True) or {}).get('status')

    if status not in ('active', 'blocked'):
        return jsonify(error='status must be active or blocked'), 400

    target = db_run(
        'SELECT id,role,status FROM users WHERE id=%s',
        (uid,),
        one=True
    )

    if not target:
        return jsonify(error='User not found'), 404

    if target['role'] == 'Administrator':
        return jsonify(
            error='Administrator accounts cannot be blocked here'
        ), 403

    db_run(
        'UPDATE users SET status=%s WHERE id=%s',
        (status, uid),
        commit=True
    )

    log('user_' + status, 'user', uid, {'status': status}, uid)

    return jsonify(message='User ' + status)


# =====================================================
# ADMIN ACTIVITY
# =====================================================

@app.get('/api/admin/activity')
@auth('Administrator')
def admin_activity():
    rows = db_run(
        '''
        SELECT
            l.id, l.action, l.entity_type, l.entity_id,
            l.details, l.ip_address, l.created_at,
            a.name AS actor_name,
            a.email AS actor_email,
            t.name AS target_name,
            t.email AS target_email
        FROM activity_logs l
        LEFT JOIN users a ON a.id=l.actor_user_id
        LEFT JOIN users t ON t.id=l.target_user_id
        ORDER BY l.created_at DESC
        LIMIT 1000
        ''',
        fetch=True
    )

    for r in rows:
        r['created_at'] = str(r['created_at'])
        r['details'] = (
            json.loads(r['details'])
            if isinstance(r['details'], str)
            else r['details']
        )

    return jsonify(activities=rows)


# =====================================================
# BOOK MANAGEMENT WITH IMAGE UPLOAD
# =====================================================

@app.route('/api/books', methods=['GET', 'POST'])
@auth()
def books():
    if request.method == 'GET':
        rows = db_run(
    'SELECT * FROM books WHERE is_active = 1 ORDER BY id DESC',
    fetch=True
)

        for book in rows:
            if book.get('image_url'):
                book['image_url'] = (
                    request.host_url.rstrip('/') + book['image_url']
                )

        return jsonify(books=rows)

    if g.user['role'] != 'Administrator':
        return jsonify(error='Admin permission required'), 403

    d = request.form if request.form else (request.get_json(silent=True) or {})

    name = (d.get('name') or '').strip()
    author = (d.get('author') or '').strip()
    category = (d.get('category') or '').strip()
    isbn = (d.get('isbn') or '').strip()

    if not name or not author:
        return jsonify(error='Book name and author are required'), 400

    image_url = None

    try:
        if 'image' in request.files:
            image_url = save_book_image(request.files['image'])

        bid = db_run(
            '''
            INSERT INTO books
            (name, author, category, isbn, image_url, is_active)
            VALUES (%s, %s, %s, %s, %s, 1)
            ''',
            (name, author, category, isbn, image_url),
            commit=True
        )
    except ValueError as e:
        return jsonify(error=str(e)), 400
    except Exception:
        if image_url:
            delete_book_image(image_url)
        raise

    log('book_created', 'book', bid, {'name': name, 'image_url': image_url})

    return jsonify(id=bid, message='Book added successfully'), 201


@app.route('/api/books/<int:bid>', methods=['PUT', 'DELETE'])
@auth('Administrator')
def book_detail(bid):
    old = db_run('SELECT * FROM books WHERE id=%s', (bid,), one=True)

    if not old:
        return jsonify(error='Book not found'), 404

    if request.method == 'DELETE':
        db_run(
            'UPDATE books SET is_active = 0 WHERE id = %s',
            (bid,),
            commit=True
        )

        log(
            'book_archived',
            'book',
            bid,
            {'name': old.get('name')}
        )

        return jsonify(
            message='Book archived successfully'
        ), 200

    d = request.form if request.form else (request.get_json(silent=True) or {})

    name = (d.get('name') or '').strip()
    author = (d.get('author') or '').strip()
    category = (d.get('category') or '').strip()
    isbn = (d.get('isbn') or '').strip()

    if not name or not author:
        return jsonify(error='Book name and author are required'), 400

    old_image = old.get('image_url')
    image_url = old_image
    new_image = None
    remove_old = str(d.get('remove_image', '')).lower() == 'true'

    try:
        if remove_old:
            image_url = None

        if 'image' in request.files:
            uploaded = save_book_image(request.files['image'])
            if uploaded:
                new_image = uploaded
                image_url = new_image
                remove_old = True

        db_run(
            '''
            UPDATE books
            SET name=%s,
                author=%s,
                category=%s,
                isbn=%s,
                image_url=%s
            WHERE id=%s
            ''',
            (name, author, category, isbn, image_url, bid),
            commit=True
        )
    except ValueError as e:
        return jsonify(error=str(e)), 400
    except Exception:
        if new_image:
            delete_book_image(new_image)
        raise

    if remove_old and old_image and old_image != image_url:
        delete_book_image(old_image)

    log(
        'book_updated',
        'book',
        bid,
        {
            'before': old,
            'after': {
                'name': name,
                'author': author,
                'category': category,
                'isbn': isbn,
                'image_url': image_url
            }
        }
    )

    return jsonify(message='Book updated successfully')


# =====================================================
# BOOK REQUESTS
# =====================================================

@app.get('/api/requests')
@auth()
def list_requests():
    if g.user['role'] == 'Administrator':
        rows = db_run(
            '''
            SELECT
                r.*,
                u.name user_name,
                u.email user_email,
                b.name book_name,
                b.author,
                b.category
            FROM book_requests r
            JOIN users u ON u.id=r.user_id
            JOIN books b ON b.id=r.book_id
            ORDER BY r.created_at DESC
            ''',
            fetch=True
        )
    else:
        rows = db_run(
            '''
            SELECT
                r.*,
                u.name user_name,
                u.email user_email,
                b.name book_name,
                b.author,
                b.category
            FROM book_requests r
            JOIN users u ON u.id=r.user_id
            JOIN books b ON b.id=r.book_id
            WHERE r.user_id=%s
            ORDER BY r.created_at DESC
            ''',
            (g.user['id'],),
            fetch=True
        )

    return jsonify(requests=rows)


@app.post('/api/requests')
@auth()
def create_request():
    raw_bid = (request.get_json(silent=True) or {}).get('book_id')

    try:
        bid = int(raw_bid)
    except (TypeError, ValueError):
        return jsonify(error='Valid book_id is required'), 400

    book = db_run(
        'SELECT id FROM books WHERE id=%s AND is_active=1',
        (bid,),
        one=True
    )

    if not book:
        return jsonify(error='Book not available'), 404

    existing = db_run(
        '''
        SELECT id FROM book_requests
        WHERE user_id=%s AND book_id=%s AND status='pending'
        ''',
        (g.user['id'], bid),
        one=True
    )

    if existing:
        return jsonify(
            error='You already have a pending request for this book'
        ), 409

    rid = db_run(
        'INSERT INTO book_requests(user_id,book_id) VALUES(%s,%s)',
        (g.user['id'], bid),
        commit=True
    )

    log('book_requested', 'request', rid, {'book_id': bid}, g.user['id'])

    return jsonify(id=rid, message='Request submitted'), 201


@app.patch('/api/requests/<int:rid>')
@auth('Administrator')
def decide_request(rid):
    status = (request.get_json(silent=True) or {}).get('status')

    if status not in ('approved', 'rejected'):
        return jsonify(error='Invalid request status'), 400

    conn = pool.get_connection()
    cur = conn.cursor(dictionary=True)

    try:
        conn.start_transaction()

        cur.execute(
            'SELECT * FROM book_requests WHERE id=%s FOR UPDATE',
            (rid,)
        )
        row = cur.fetchone()

        if not row:
            conn.rollback()
            return jsonify(error='Request not found'), 404

        if row['status'] != 'pending':
            conn.rollback()
            return jsonify(
                error='This request has already been processed'
            ), 409

        cur.execute(
            'UPDATE book_requests SET status=%s WHERE id=%s',
            (status, rid)
        )

        if status == 'approved':
            cur.execute(
                '''
                INSERT INTO issued_books
                (request_id,user_id,book_id,issue_date)
                VALUES(%s,%s,%s,%s)
                ''',
                (rid, row['user_id'], row['book_id'], date.today())
            )

        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        cur.close()
        conn.close()

    log('request_' + status, 'request', rid, {'status': status}, row['user_id'])

    return jsonify(message='Request ' + status)


# =====================================================
# ISSUED BOOKS
# =====================================================

@app.get('/api/issued')
@auth()
def issued():
    sql = '''
    SELECT
        i.*,
        b.name book_name,
        b.author,
        b.category,
        u.name user_name,
        u.email user_email
    FROM issued_books i
    JOIN books b ON b.id=i.book_id
    JOIN users u ON u.id=i.user_id
    '''

    if g.user['role'] == 'Administrator':
        rows = db_run(sql + ' ORDER BY i.id DESC', fetch=True)
    else:
        rows = db_run(
            sql + ' WHERE i.user_id=%s ORDER BY i.id DESC',
            (g.user['id'],),
            fetch=True
        )

    return jsonify(issued=rows)


@app.post('/api/issued/<int:iid>/return-request')
@auth()
def return_request(iid):
    row = db_run('SELECT * FROM issued_books WHERE id=%s', (iid,), one=True)

    if not row or (
        g.user['role'] != 'Administrator'
        and row['user_id'] != g.user['id']
    ):
        return jsonify(error='Issued book not found'), 404

    if row['returned_at'] is not None:
        return jsonify(error='Book has already been returned'), 409

    db_run(
        'UPDATE issued_books SET return_requested=1 WHERE id=%s',
        (iid,),
        commit=True
    )

    log('return_requested', 'issued_book', iid, {}, row['user_id'])

    return jsonify(message='Return request sent')


@app.post('/api/issued/<int:iid>/return')
@auth('Administrator')
def complete_return(iid):
    row = db_run('SELECT * FROM issued_books WHERE id=%s', (iid,), one=True)

    if not row:
        return jsonify(error='Issued book not found'), 404

    if row['returned_at'] is not None:
        return jsonify(error='Book has already been returned'), 409

    db_run(
        'UPDATE issued_books SET returned_at=%s WHERE id=%s',
        (date.today(), iid),
        commit=True
    )

    log('book_returned', 'issued_book', iid, {}, row['user_id'])

    return jsonify(message='Book marked returned')


# =====================================================
# ADMIN DASHBOARD
# =====================================================

@app.get('/api/admin/dashboard')
@auth('Administrator')
def admin_dashboard():
    recent = db_run(
        '''
        SELECT
            l.id,
            l.action,
            l.entity_type,
            l.details,
            l.created_at,
            a.name actor_name,
            t.name target_name
        FROM activity_logs l
        LEFT JOIN users a ON a.id=l.actor_user_id
        LEFT JOIN users t ON t.id=l.target_user_id
        ORDER BY l.created_at DESC
        LIMIT 12
        ''',
        fetch=True
    )

    for r in recent:
        r['created_at'] = str(r['created_at'])
        r['details'] = (
            json.loads(r['details'])
            if isinstance(r['details'], str)
            else r['details']
        )

    return jsonify(
        users=db_run(
            "SELECT COUNT(*) n FROM users WHERE role='User'",
            one=True
        )['n'],
        books=db_run(
       'SELECT COUNT(*) n FROM books WHERE is_active = 1',
        one=True
        )['n'],
        pending=db_run(
            "SELECT COUNT(*) n FROM book_requests WHERE status='pending'",
            one=True
        )['n'],
        issued=db_run(
            'SELECT COUNT(*) n FROM issued_books WHERE returned_at IS NULL',
            one=True
        )['n'],
        recent=recent
    )


# =====================================================
# ADMIN RETURNED BOOKS
# =====================================================

@app.get('/api/admin/returned')
@auth('Administrator')
def admin_returned():
    return jsonify(
        returned=db_run(
            '''
            SELECT
                i.id,
                i.returned_at,
                u.name user_name,
                u.email user_email,
                b.name book_name
            FROM issued_books i
            JOIN users u ON u.id=i.user_id
            JOIN books b ON b.id=i.book_id
            WHERE i.returned_at IS NOT NULL
            ORDER BY i.returned_at DESC
            ''',
            fetch=True
        )
    )


# =====================================================
# ADMIN STUDENTS
# =====================================================

@app.get('/api/admin/students')
@auth('Administrator')
def admin_students():
    return jsonify(
        users=db_run(
            '''
            SELECT id,name,email,phone,location,status,created_at
            FROM users
            WHERE role='User'
            ORDER BY created_at DESC
            ''',
            fetch=True
        )
    )


# =====================================================
# ERROR HANDLERS
# =====================================================

@app.errorhandler(404)
def not_found(_):
    return jsonify(error='API route not found'), 404


@app.errorhandler(413)
def file_too_large(_):
    return jsonify(error='Image must be 5 MB or smaller.'), 413


@app.errorhandler(500)
def server_error(_):
    app.logger.exception('Internal server error')
    return jsonify(
        error='Internal server error. Check backend terminal.'
    ), 500


# =====================================================
# RUN APPLICATION
# =====================================================

if __name__ == '__main__':
    app.run(
        host='127.0.0.1',
        port=5000,
        debug=False
    )