// Starter menus. Prices are examples only; the owner replaces them.

export const TEMPLATES = [
  {
    id: 'cafe',
    label: 'Karak café',
    menu: {
      v: 1, n: 'Sunset Karak Café', t: 'Fresh karak, sandwiches and sweets', c: 'OMR', w: '',
      cats: [
        { n: 'Hot drinks', na: 'مشروبات ساخنة', i: [
          { n: 'Karak tea', na: 'شاي كرك', d: 'Slow-brewed with cardamom and evaporated milk', p: '0.200', tags: ['popular'], off: false },
          { n: 'Saffron karak', na: 'كرك بالزعفران', d: 'Our karak with a pinch of saffron', p: '0.300', tags: [], off: false },
          { n: 'Omani kahwa', na: 'قهوة عمانية', d: 'Light roast with cardamom, served with dates', p: '0.500', tags: [], off: false },
        ] },
        { n: 'Sandwiches', na: 'سندويشات', i: [
          { n: 'Chicken chapati roll', na: 'رول تشباتي دجاج', d: 'Spiced chicken, garlic sauce and pickles', p: '0.600', tags: ['popular'], off: false },
          { n: 'Cheese & zaatar', na: 'جبن وزعتر', d: 'Melted cheese with zaatar on paratha', p: '0.400', tags: ['veg'], off: false },
          { n: 'Spicy egg paratha', na: 'براتا بيض حار', d: 'Egg, green chilli and onion', p: '0.450', tags: ['spicy', 'veg'], off: false },
        ] },
        { n: 'Sweets', na: 'حلويات', i: [
          { n: 'Luqaimat', na: 'لقيمات', d: 'Six pieces with date syrup', p: '0.800', tags: ['veg'], off: false },
          { n: 'Saffron cake', na: 'كيك الزعفران', d: 'Soft sponge soaked in saffron milk', p: '1.200', tags: ['new'], off: false },
        ] },
      ],
    },
  },
  {
    id: 'kerala',
    label: 'Kerala restaurant',
    menu: {
      v: 1, n: 'Malabar Kitchen', t: 'Home-style Kerala meals', c: 'OMR', w: '',
      cats: [
        { n: 'Breakfast', na: 'فطور', i: [
          { n: 'Appam with egg curry', na: 'أبام مع كاري البيض', d: 'Two appams and egg roast', p: '0.900', tags: ['popular'], off: false },
          { n: 'Puttu & kadala', na: 'بوتو وكدالا', d: 'Steamed rice cake with black chickpea curry', p: '0.700', tags: ['veg'], off: false },
        ] },
        { n: 'Meals', na: 'وجبات', i: [
          { n: 'Kerala fish meals', na: 'وجبة سمك كيرالا', d: 'Rice, fish curry, fry, thoran and pappadam', p: '1.800', tags: ['popular', 'spicy'], off: false },
          { n: 'Veg sadya plate', na: 'صحن سديا نباتي', d: 'Rice with sambar, avial, thoran and payasam', p: '1.500', tags: ['veg'], off: false },
          { n: 'Chicken biryani', na: 'برياني دجاج', d: 'Thalassery-style with raita and pickle', p: '1.600', tags: [], off: false },
        ] },
        { n: 'Drinks', na: 'مشروبات', i: [
          { n: 'Fresh lime soda', na: 'صودا ليمون', d: 'Sweet or salted', p: '0.400', tags: ['veg'], off: false },
          { n: 'Sulaimani', na: 'سليماني', d: 'Black tea with lemon and spices', p: '0.200', tags: ['veg'], off: false },
        ] },
      ],
    },
  },
  {
    id: 'grill',
    label: 'Grill & shawarma',
    menu: {
      v: 1, n: 'Coal Fire Grill', t: 'Charcoal grills and shawarma', c: 'OMR', w: '',
      cats: [
        { n: 'Shawarma', na: 'شاورما', i: [
          { n: 'Chicken shawarma', na: 'شاورما دجاج', d: 'Garlic sauce, pickles and fries inside', p: '0.500', tags: ['popular'], off: false },
          { n: 'Meat shawarma', na: 'شاورما لحم', d: 'Tahini, tomato and onion', p: '0.700', tags: [], off: false },
        ] },
        { n: 'Grills', na: 'مشويات', i: [
          { n: 'Mixed grill platter', na: 'مشاوي مشكلة', d: 'Shish tawook, kebab and lamb chops for two', p: '5.500', tags: ['popular'], off: false },
          { n: 'Spicy chicken wings', na: 'أجنحة دجاج حارة', d: 'Eight pieces with chilli garlic', p: '1.900', tags: ['spicy'], off: false },
        ] },
        { n: 'Sides', na: 'أطباق جانبية', i: [
          { n: 'Hummus', na: 'حمص', d: 'With olive oil and warm bread', p: '0.800', tags: ['veg'], off: false },
          { n: 'Fattoush', na: 'فتوش', d: 'Crisp bread, sumac and pomegranate', p: '1.000', tags: ['veg', 'new'], off: false },
        ] },
      ],
    },
  },
];
