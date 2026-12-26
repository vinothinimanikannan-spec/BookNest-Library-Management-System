export const starterBooks = [
  {id:101,name:'The Secret Garden',author:'Frances Hodgson Burnett',category:'Classic',isbn:'9780141321063'},
  {id:102,name:'Anne of Green Gables',author:'L. M. Montgomery',category:'Fiction',isbn:'9780553213133'},
  {id:103,name:'The Little Prince',author:'Antoine de Saint-Exupery',category:'Fantasy',isbn:'9780156012195'},
  {id:104,name:'To Kill a Mockingbird',author:'Harper Lee',category:'Classic',isbn:'9780061120084'},
  {id:105,name:'1984',author:'George Orwell',category:'Dystopian',isbn:'9780451524935'},
  {id:106,name:'Animal Farm',author:'George Orwell',category:'Political Fiction',isbn:'9780451526342'},
  {id:107,name:'The Book Thief',author:'Markus Zusak',category:'Historical Fiction',isbn:'9780375842207'},
  {id:108,name:'The Fault in Our Stars',author:'John Green',category:'Romance',isbn:'9780142424179'},
  {id:109,name:'The Hunger Games',author:'Suzanne Collins',category:'Adventure',isbn:'9780439023481'},
  {id:110,name:'Percy Jackson and the Lightning Thief',author:'Rick Riordan',category:'Fantasy',isbn:'9780786838653'},
  {id:111,name:'The Chronicles of Narnia',author:'C. S. Lewis',category:'Fantasy',isbn:'9780066238500'},
  {id:112,name:'The Diary of a Young Girl',author:'Anne Frank',category:'Biography',isbn:'9780553296983'},
  {id:113,name:'Sapiens',author:'Yuval Noah Harari',category:'History',isbn:'9780062316097'},
  {id:114,name:'Think and Grow Rich',author:'Napoleon Hill',category:'Self Help',isbn:'9781585424337'},
  {id:115,name:'Deep Work',author:'Cal Newport',category:'Productivity',isbn:'9781455586691'},
  {id:116,name:'The Power of Habit',author:'Charles Duhigg',category:'Self Help',isbn:'9780812981605'},
  {id:117,name:'The 5 AM Club',author:'Robin Sharma',category:'Self Help',isbn:'9781443456623'},
  {id:118,name:'Man’s Search for Meaning',author:'Viktor E. Frankl',category:'Psychology',isbn:'9780807014271'},
  {id:119,name:'The Monk Who Sold His Ferrari',author:'Robin Sharma',category:'Fiction',isbn:'9780062515674'},
  {id:120,name:'The Intelligent Investor',author:'Benjamin Graham',category:'Finance',isbn:'9780060555665'},
  {id:121,name:'The Blue Umbrella',author:'Ruskin Bond',category:'Fiction',isbn:'9788171673407'},
  {id:122,name:'Malgudi Days',author:'R. K. Narayan',category:'Short Stories',isbn:'9788185986173'},
  {id:123,name:'Wuthering Heights',author:'Emily Bronte',category:'Classic',isbn:'9780141439556'},
  {id:124,name:'The Kite Runner',author:'Khaled Hosseini',category:'Fiction',isbn:'9781594631931'},
  {id:125,name:'The Midnight Library',author:'Matt Haig',category:'Fantasy',isbn:'9780525559474'}
];

export const DEFAULT_COVER =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420" viewBox="0 0 300 420">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ede9fe"/>
          <stop offset="100%" stop-color="#ddd6fe"/>
        </linearGradient>
      </defs>
      <rect width="300" height="420" rx="16" fill="url(#g)"/>
      <rect x="46" y="70" width="208" height="280" rx="12" fill="#ffffff" fill-opacity="0.72" stroke="#c4b5fd" stroke-width="2"/>
      <text x="150" y="200" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="44">📖</text>
      <text x="150" y="245" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="700" fill="#5b21b6">BookNest</text>
      <text x="150" y="272" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="#6d28d9">No Cover Image</text>
    </svg>`
  );

export const coverFor = (book) => {
  if (book?.image_url) return book.image_url;
  if (book?.cover_image) return book.cover_image;

  if (book?.isbn) {
    return `https://covers.openlibrary.org/b/isbn/${book.isbn}-L.jpg?default=false`;
  }

  return DEFAULT_COVER;
};