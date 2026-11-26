/* =========================================================
   LABISCO BED & WINDOWS FASHION – WEBSITE SETTINGS
   Edit ONLY this file to change numbers, prices and links.
   ⚠ Prices below are SAMPLE figures for the student project.
     Replace every price with the owner's real prices before
     the site goes live.
   ========================================================= */
window.LBW = {
  BRAND: 'Labisco',
  BRAND_FULL: 'Labisco Bed & Windows Fashion',
  SHORT: 'LBW',
  TAGLINE: 'Style your space, sleep in comfort.',
  SLOGAN: 'Quality fabrics. Beautiful spaces.',
  WHATSAPP: ['0507011011', '0502867016'],      // first number receives website orders
  EMAIL: 'labisco.wbf@gmail.com',
  LOCATION: 'Lashibi, off Community 19 Junction',
  GPS: '',                                     // Ghana Post GPS address, e.g. 'GT-xxx-xxxx' (leave '' to hide)
  MAP_URL: 'https://www.google.com/maps/search/?api=1&query=Lashibi+Community+19+Junction',
  HOURS: '',                                   // e.g. 'Mon–Sat, 8:00 am – 6:00 pm' (leave '' to hide)
  INSTAGRAM: '', TIKTOK: '', FACEBOOK: '',     // handles without @ (leave '' to hide)

  MOMO_MERCHANT: '',                           // MoMo merchant number when registered ('' = hidden)
  MOMO_NAME: 'Labisco Bed & Windows Fashion',

  ORDER_FORM_URL: '',                          // Google Form link (Milestone 7)
  SHEET_CSV_URL: '',                           // Published "Orders" sheet CSV for the dashboard (Milestone 9)

  /* ---------- BEDSHEETS ---------- */
  SIZES: [                                     // common Ghanaian bed sizes (feet)
    { id: '4x6', name: '4 × 6 (single)' },
    { id: '5x6', name: '5 × 6 (double)' },
    { id: '6x6', name: '6 × 6 (queen / king)' },
    { id: '7x7', name: '7 × 7 (super king)' }
  ],
  SETS: [                                      // SAMPLE prices in GH₵ – confirm with the owner
    { id: 'sheet', name: 'Bedsheet set', note: 'Bedsheet + 2 pillowcases',
      prices: { '4x6': 180, '5x6': 220, '6x6': 260, '7x7': 320 } },
    { id: 'duvet', name: 'Duvet set', note: 'Duvet + bedsheet + 2 pillowcases',
      prices: { '4x6': 380, '5x6': 450, '6x6': 520, '7x7': 620 } }
  ],
  DESIGNS: [                                   // add a design: put the photo in  and add a line
    { id: 'floral-rose',    name: 'Floral Rose',    img: 'bed1.jpg', tag: 'Bestseller' },
    { id: 'golden-diamond', name: 'Golden Diamond', img: 'bed2.jpg', tag: 'New arrival' },
    { id: 'coastal-stripe', name: 'Coastal Stripe', img: 'bed3.jpg', tag: '' },
    { id: 'soft-rose',      name: 'Soft Rose',      img: 'bed4.jpg', tag: '' },
    { id: 'pink-dots',      name: 'Pink Dots',      img: 'bed5.jpg', tag: 'Kids’ room' }
  ],
  SOLD_OUT: [],                                // e.g. ['pink-dots:7x7'] hides that size for that design

  /* ---------- CURTAINS (estimator) ---------- */
  CURTAIN: {                                   // SAMPLE prices in GH₵ – confirm with the owner
    FABRIC_WIDTH_M: 2.8,                       // wide-width fabric; drops above this are confirmed on measuring
    ALLOWANCE_M: 0.3,                          // extra width/drop for overlap and hems
    FABRICS: [                                 // photo for each: curtain-<id>.jpg
      { id: 'printed',  name: 'Printed fabric',          perM: 60,  note: 'Modern prints for everyday rooms' },
      { id: 'jacquard', name: 'Jacquard / patterned',    perM: 75,  note: 'Woven pattern, rich texture' },
      { id: 'blackout', name: 'Blackout',                perM: 80,  note: 'Blocks light and heat; pairs with a printed centre panel' },
      { id: 'velvet',   name: 'Velvet with sheer lining', perM: 120, note: 'Rich, hotel look with soft white sheers' }
    ],
    STYLES: [
      { id: 'eyelet', name: 'Eyelet (rings)', fullness: 1.8, sewPerPanel: 60 },
      { id: 'pleat',  name: 'Pinch pleat',    fullness: 2.2, sewPerPanel: 90 },
      { id: 'rod',    name: 'Rod pocket',     fullness: 1.6, sewPerPanel: 50 }
    ],
    RAIL_PER_M: 90,                            // curtain rod / rail per metre
    INSTALL_PER_WINDOW: 80,
    MEASURE_VISIT: 0,                          // 0 = free measuring visit
    DEPOSIT_PCT: 60                            // deposit before sewing starts
  }
};
