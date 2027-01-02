/* Listings and visits use this site's own /api, managed at /admin.
   While the form addresses are empty, every form opens the visitor's email app with a
   message to Maryott. */
window.MARYOTT_CONFIG = {
  email: 'Maryottrealty@gmail.com',

  // Where /#admin goes: this site's own admin page.
  adminUrl: '/admin',

  // Address that returns the live listings as JSON: an array, or {"listings":[...]}.
  // Same fields as listings.js. "photo" must be an image address.
  listingsUrl: '/api/listings',

  // Address that accepts a POST of JSON from the deals sign-up form.
  signupUrl: '',

  // Address that accepts a POST of JSON from every other form.
  // "form" says which: inquiry, listing, contractor, contact, my-listings.
  formUrl: '',

  // Address that saves a request made on a listing page and emails the listing principal.
  leadUrl: '/api/lead',

  // Address that records visits and listing views, such as '/api/track'.
  // See api/track.js. Empty means nothing is recorded.
  statsUrl: '/api/track'
};
