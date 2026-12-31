/* ROBERT: connect the site to the live system here.
   While these are empty, the site shows the copy in listings.js, and every form
   opens the visitor's email app with a message to Maryott. Nothing is stored. */
window.MARYOTT_CONFIG = {
  email: 'Maryottrealty@gmail.com',

  // Where /#admin and /admin go: the sign-in page for the live site. vercel.json holds
  // the same address for /admin.
  adminUrl: 'https://maryottrealty.com/admin',

  // Address that returns the live listings as JSON: an array, or {"listings":[...]}.
  // Same fields as listings.js. "photo" must be an image address.
  listingsUrl: '',

  // Address that accepts a POST of JSON from the deals sign-up form.
  signupUrl: '',

  // Address that accepts a POST of JSON from every other form.
  // "form" says which: inquiry, listing, contractor, contact, my-listings.
  formUrl: '',

  // Address that records visits and listing views, such as '/api/track'.
  // See admin/visitor-stats-server.mjs. Empty means nothing is recorded.
  statsUrl: ''
};
