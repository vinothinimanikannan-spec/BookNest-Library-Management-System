import React, { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Trash2,
  Pencil,
  ImagePlus,
  X
} from 'lucide-react';

import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { coverFor, DEFAULT_COVER } from '../data';

export default function Books() {

  const [books, setBooks] = useState([]);
  const [q, setQ] = useState('');
  const [show, setShow] = useState(false);
  const [edit, setEdit] = useState(null);
  const [preview, setPreview] = useState('');
  const [removeImage, setRemoveImage] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    author: '',
    category: '',
    isbn: '',
    image: null
  });

  const load = async () => {
    try {
      const d = await api('/books');
      setBooks(d.books || []);
    } catch (e) {
      alert(e.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const clear = () => {

    if (preview.startsWith('blob:')) {
      URL.revokeObjectURL(preview);
    }

    setForm({
      name: '',
      author: '',
      category: '',
      isbn: '',
      image: null
    });

    setPreview('');
    setEdit(null);
    setRemoveImage(false);
    setShow(false);
  };

  const selectImage = (e) => {

    const file = e.target.files?.[0];

    if (!file) return;

    const allowed = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowed.includes(file.type)) {
      alert('Select JPG, PNG or WEBP image.');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must be below 5 MB.');
      e.target.value = '';
      return;
    }

    if (preview.startsWith('blob:')) {
      URL.revokeObjectURL(preview);
    }

    setForm(prev => ({
      ...prev,
      image: file
    }));

    setPreview(URL.createObjectURL(file));
    setRemoveImage(false);
  };

  const save = async () => {

    if (!form.name.trim() || !form.author.trim()) {
      alert('Book name and author are required.');
      return;
    }

    setSaving(true);

    try {

      const data = new FormData();

      data.append('name', form.name.trim());
      data.append('author', form.author.trim());
      data.append('category', form.category.trim());
      data.append('isbn', form.isbn.trim());

      if (form.image) {
        data.append('image', form.image);
      }

      if (removeImage) {
        data.append('remove_image', 'true');
      }

      if (edit) {

        await api(`/books/${edit}`, {
          method: 'PUT',
          body: data
        });

      } else {

        await api('/books', {
          method: 'POST',
          body: data
        });

      }

      alert('Book saved successfully!');

      clear();
      await load();

    } catch (e) {

      alert(e.message);

    } finally {

      setSaving(false);

    }
  };

  const remove = async (id) => {

    if (!confirm('Delete this book?')) return;

    try {

      await api(`/books/${id}`, {
        method: 'DELETE'
      });

      alert('Book deleted successfully!');

      await load();

    } catch (e) {

      alert(e.message);

    }
  };

  const editBook = (b) => {

    setEdit(b.id);

    setForm({
      name: b.name || '',
      author: b.author || '',
      category: b.category || '',
      isbn: b.isbn || '',
      image: null
    });

    setPreview(b.image_url || b.cover_image || '');
    setRemoveImage(false);
    setShow(true);
  };

  const filtered = books.filter(b =>
    `${b.name} ${b.author} ${b.category}`
      .toLowerCase()
      .includes(q.toLowerCase())
  );

  return (

    <div className="dashboard">

      <h2>Books Management</h2>

      <p className="welcome">
        Manage your library books and cover images.
      </p>

      <button onClick={() => {
        clear();
        setShow(true);
      }}>
        <Plus size={17} /> Add New Book
      </button>

      {show && (

        <div className="recent-books">

          <h3>{edit ? 'Edit Book' : 'Add New Book'}</h3>

          <div className="book-image-upload">

            <label>Book Cover Image</label>

            <div className="image-preview">

              {preview ? (

                <img
                  src={preview}
                  alt="Book Preview"
                  onError={e => {
                    if (e.currentTarget.src !== DEFAULT_COVER) {
                      e.currentTarget.src = DEFAULT_COVER;
                    }
                  }}
                />

              ) : (

                <div className="image-placeholder">
                  <ImagePlus size={35} />
                  <span>Upload Book Cover</span>
                </div>

              )}

            </div>

            <label className="upload-btn">

              <ImagePlus size={17} />
              Choose Image

              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={selectImage}
                hidden
              />

            </label>

            {preview && (

              <button
                type="button"
                className="remove-img-btn"
                onClick={() => {

                  if (preview.startsWith('blob:')) {
                    URL.revokeObjectURL(preview);
                  }

                  setPreview('');
                  setForm(prev => ({
                    ...prev,
                    image: null
                  }));

                  setRemoveImage(true);

                }}
              >
                <X size={16} /> Remove Image
              </button>

            )}

          </div>

          {['name', 'author', 'category', 'isbn'].map(k => (

            <input
              key={k}
              placeholder={k.toUpperCase()}
              value={form[k]}
              onChange={e =>
                setForm(prev => ({
                  ...prev,
                  [k]: e.target.value
                }))
              }
            />

          ))}

          <button
            onClick={save}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Book'}
          </button>

          <button onClick={clear}>
            Cancel
          </button>

        </div>

      )}

      <div className="nav-search">

        <Search />

        <input
          placeholder="Search books..."
          value={q}
          onChange={e => setQ(e.target.value)}
        />

      </div>

      <div className="recent-books">

        <h3>Book List ({filtered.length})</h3>

        <table>

          <thead>
            <tr>
              <th>Cover</th>
              <th>Book</th>
              <th>Author</th>
              <th>Category</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>

            {filtered.map(b => (

              <tr key={b.id}>

                <td>
                  <img
                    className="table-cover"
                    src={b.image_url || b.cover_image || coverFor(b)}
                    alt={b.name}
                    onError={e => {
                      if (e.currentTarget.src !== DEFAULT_COVER) {
                        e.currentTarget.src = DEFAULT_COVER;
                      }
                    }}
                  />
                </td>

                <td>
                  <Link to={`/books/${b.id}`}>
                    {b.name}
                  </Link>
                </td>

                <td>{b.author}</td>

                <td>{b.category}</td>

                <td>

                  <button onClick={() => editBook(b)}>
                    <Pencil size={15} /> Edit
                  </button>

                  <button onClick={() => remove(b.id)}>
                    <Trash2 size={15} /> Delete
                  </button>

                </td>

              </tr>

            ))}

            {filtered.length === 0 && (
              <tr>
                <td colSpan="5">
                  No books found.
                </td>
              </tr>
            )}

          </tbody>

        </table>

      </div>

    </div>

  );
}
