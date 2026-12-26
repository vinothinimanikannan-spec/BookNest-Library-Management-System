import React, { useMemo, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  BookOpen,
  ClipboardList,
  BookCheck,
  UserCircle,
  LogOut,
  Search,
  LibraryBig,
  Sparkles,
  Clock3,
  ArrowRight,
  BookMarked,
  FlaskConical,
  Globe2,
  Monitor,
  Palette,
  X
} from "lucide-react";

import { coverFor, DEFAULT_COVER } from "../data";
import { api, clearSession } from "../lib/api";

import "./UserPages.css";
import "./UserDashboard.css";

function UserDashboard() {
  const user = JSON.parse(
    localStorage.getItem("currentUser") || "null"
  );

  const navigate = useNavigate();

  const [confirmLogout, setConfirmLogout] = useState(false);
  const [books, setBooks] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [myIssued, setMyIssued] = useState([]);

  useEffect(() => {
    Promise.all([
      api("/books"),
      api("/requests"),
      api("/issued")
    ])
      .then(([b, r, i]) => {
        setBooks(b.books || []);
        setMyRequests(r.requests || []);
        setMyIssued(i.issued || []);
      })
      .catch((e) => alert(e.message));
  }, []);

  const pendingRequests = myRequests.filter(
    (item) => item.status === "pending"
  ).length;

  const categories = useMemo(() => {
    const values = [
      ...new Set(
        books.map((book) => book.category).filter(Boolean)
      )
    ];

    return values.slice(0, 6);
  }, [books]);

  const latestBooks = [...books].slice(-4).reverse();

  const logout = () => {
    clearSession();
    navigate("/login");
  };

  const categoryIcons = [
    BookOpen,
    FlaskConical,
    Globe2,
    Monitor,
    BookMarked,
    Palette
  ];

  return (
    <div className="user-page user-home">

      {/* TOP NAVIGATION */}

      <header className="user-topbar user-home-nav">

        <Link
          to="/user-dashboard"
          className="user-brand"
        >
          <span className="user-brand-icon">
            <LibraryBig size={23} />
          </span>

          <span>
            BookNest
            <small>YOUR CAMPUS LIBRARY</small>
          </span>
        </Link>

        <nav className="user-home-links">

          <Link
            className="active"
            to="/user-dashboard"
          >
            Home
          </Link>

          <Link to="/user-books">
            Explore Books
          </Link>

          <Link to="/my-requests">
            My Requests
          </Link>

          <Link to="/my-issued-books">
            Issued Books
          </Link>

          <Link to="/my-profile">
            My Profile
          </Link>

        </nav>

        <button
          className="user-logout"
          onClick={() => setConfirmLogout(true)}
        >
          <LogOut size={17} />
          Logout
        </button>

      </header>

      {/* LOGOUT CONFIRMATION */}

      {confirmLogout && (
        <div className="modal-backdrop">

          <div className="confirm-modal">

            <h3>Logout from BookNest?</h3>

            <p>
              Are you sure you want to end this session?
            </p>

            <div className="modal-actions">

              <button
                onClick={() => setConfirmLogout(false)}
              >
                Stay
              </button>

              <button
                className="danger-btn"
                onClick={logout}
              >
                Yes, Logout
              </button>

            </div>

          </div>

        </div>
      )}

      {/* HERO SECTION */}

      <section className="library-hero">

        <div className="library-hero-copy">

          <span className="library-eyebrow">
            <Sparkles size={15} />
            A SPACE FOR EVERY READER
          </span>

          <h1>
            Your next favourite
            <br />
            <em>book is waiting.</em>
          </h1>

          <p>
            Discover books, explore new subjects and keep
            track of your library journey — all in one place.
          </p>

          <Link
            to="/user-books"
            className="library-primary-link"
          >
            Explore the library
            <ArrowRight size={17} />
          </Link>

        </div>

        <div
          className="library-hero-art"
          aria-hidden="true"
        >

          <div className="hero-orbit orbit-one"></div>
          <div className="hero-orbit orbit-two"></div>

          <div className="hero-book book-back">
            READ
          </div>

          <div className="hero-book book-front">

            <BookOpen size={45} />

            <span>
              BOOKS
              <br />
              OPEN
              <br />
              WORLDS
            </span>

          </div>

          <div className="hero-spark spark-one">✦</div>
          <div className="hero-spark spark-two">✧</div>

        </div>

      </section>

      {/* WELCOME SECTION */}

      <section className="library-greeting-row">

        <div>

          <span className="library-muted-label">
            YOUR LIBRARY SPACE
          </span>

          <h2>
            Welcome back,{" "}
            {user?.name?.split(" ")[0] || "Reader"}
          </h2>

          <p>
            Pick up where you left off or find something
            new to read.
          </p>

        </div>

        <Link
          to="/my-profile"
          className="library-profile-shortcut"
        >
          <UserCircle size={19} />
          My profile
        </Link>

      </section>

      {/* STATISTICS */}

      <section className="library-stat-grid">

        <Link
          to="/user-books"
          className="library-stat-card"
        >

          <span className="stat-icon lavender">
            <BookOpen />
          </span>

          <span>
            <strong>{books.length}</strong>
            <small>Library books</small>
          </span>

        </Link>

        <Link
          to="/my-requests"
          className="library-stat-card"
        >

          <span className="stat-icon peach">
            <ClipboardList />
          </span>

          <span>
            <strong>{myRequests.length}</strong>
            <small>My requests</small>
          </span>

        </Link>

        <Link
          to="/my-requests"
          className="library-stat-card"
        >

          <span className="stat-icon mint">
            <Clock3 />
          </span>

          <span>
            <strong>{pendingRequests}</strong>
            <small>Pending requests</small>
          </span>

        </Link>

        <Link
          to="/my-issued-books"
          className="library-stat-card"
        >

          <span className="stat-icon blue">
            <BookCheck />
          </span>

          <span>
            <strong>{myIssued.length}</strong>
            <small>Books issued to me</small>
          </span>

        </Link>

      </section>

      {/* CATEGORY SECTION */}

      <section className="library-section">

        <div className="library-section-heading">

          <div>

            <span className="library-muted-label">
              FIND YOUR NEXT READ
            </span>

            <h2>Explore by category</h2>

          </div>

          <Link to="/user-books">
            View all books
            <ArrowRight size={16} />
          </Link>

        </div>

        {categories.length ? (

          <div className="library-category-grid">

            {categories.map((category, index) => {

              const CategoryIcon =
                categoryIcons[index % categoryIcons.length];

              return (

                <Link
                  to="/user-books"
                  className={`library-category category-${index % 6}`}
                  key={category}
                >

                  <span className="category-icon">
                    <CategoryIcon size={25} />
                  </span>

                  <strong>{category}</strong>

                  <small>Explore collection</small>

                </Link>

              );

            })}

          </div>

        ) : (

          <div className="library-empty-inline">
            Book categories will appear here when the Admin
            adds books to the library.
          </div>

        )}

      </section>

      {/* RECENTLY ADDED BOOKS */}

      <section className="library-section library-latest-section">

        <div className="library-section-heading">

          <div>

            <span className="library-muted-label">
              FRESH FROM THE SHELVES
            </span>

            <h2>Recently added books</h2>

          </div>

          <Link to="/user-books">
            Browse library
            <ArrowRight size={16} />
          </Link>

        </div>

        {latestBooks.length ? (

          <div className="library-latest-grid">

            {latestBooks.map((book) => (

              <Link
                to="/user-books"
                className="library-book-tile"
                key={book.id}
              >

                <div className="library-cover-wrap">

                  <img
                    src={coverFor(book)}
                    alt={`${book.name} cover`}
                    onError={(e) => {
                      if (e.currentTarget.src !== DEFAULT_COVER) {
                        e.currentTarget.src = DEFAULT_COVER;
                      }
                    }}
                  />

                </div>

                <strong>{book.name}</strong>

                <small>
                  {book.author || "Author not specified"}
                </small>

                <span>
                  <BookMarked size={14} />
                  View in library
                </span>

              </Link>

            ))}

          </div>

        ) : (

          <div className="library-empty-inline">
            New books added by your librarian will appear here.
          </div>

        )}

      </section>

      {/* HELP SECTION */}

      <section className="library-help-strip">

        <div className="help-strip-icon">
          <Search size={22} />
        </div>

        <div>

          <strong>
            Looking for a particular book?
          </strong>

          <p>
            Search by title, author or category in the
            library catalogue.
          </p>

        </div>

        <Link to="/user-books">
          Search books
          <ArrowRight size={16} />
        </Link>

      </section>

      {/* FOOTER */}

      <footer className="library-footer">
        © BookNest Library · Read, learn and discover.
      </footer>

    </div>
  );
}

export default UserDashboard;